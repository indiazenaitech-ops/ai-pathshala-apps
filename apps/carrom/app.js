/* Carrom: UI, drawing, input, animation, computer turns, saving. Physics in physics.js, rules in rules.js. */
(function () {
  'use strict';
  var SLUG = 'carrom';
  var P = window.CRPHYS, R = window.CRRULES, B = P.B;
  var store = EDU.store(SLUG);
  var $ = EDU.$;
  var FR = 6.5, TOTAL = 74 + 2 * FR;       /* frame width and full board size, cm */
  var MAX_PULL = 15;                        /* cm of pull-back for full power */

  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'wa_game' });

  /* ------------------------------------------------------------------ settings + match */
  var LEVELS = ['easy', 'medium', 'hard'];
  function loadSettings() {
    var s = store.get('settings', null) || {};
    return {
      mode: R.MODES.indexOf(s.mode) >= 0 ? s.mode : 'pvp', level: LEVELS.indexOf(s.level) >= 0 ? s.level : 'medium',
      match: R.MATCH[s.match] ? s.match : 'short', queenFirst: s.queenFirst !== false, n: s.n === 3 || s.n === 4 ? s.n : 2,
      names: [0, 1, 2, 3].map(function (i) { return String((Array.isArray(s.names) && s.names[i]) || '').slice(0, 20); }),
      turn: s.turn === true || s.turn === false ? s.turn : null,      /* the board turns for whoever plays: null = only with 3 or 4 people */
      guide: s.guide !== false, paths: !!s.paths, sound: !!s.sound
    };
  }
  var SET = loadSettings();
  function saveSettings() { store.set('settings', SET); }

  function validMatch(m) {
    try {
      if (!m || m.v !== 1 || R.MODES.indexOf(m.mode) < 0 || !m.board || !Array.isArray(m.board.pieces) || m.board.pieces.length !== 20) return false;
      if (!R.MATCH[m.opts && m.opts.match]) return false;
      var ok = m.board.pieces.every(function (p) {
        return p && typeof p.id === 'string' && 'wbqs'.indexOf(p.k) >= 0 && isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 40 && Math.abs(p.y) < 40;
      });
      if (!ok || !Array.isArray(m.scores) || m.scores.length !== 2) return false;
      if (!R.okSeat(m.seat, m.n)) { m.n = 2; m.seat = R.seating(2); }      /* a match kept from the time when there were always two */
      m.sides = R.sidesOf(m.seat);
      if (!(m.board.turn >= 0 && m.board.turn < m.seat.length)) return false;
      m.board.pieces.forEach(function (p) { p.vx = 0; p.vy = 0; p.r = p.k === 's' ? B.SR : B.CR; p.m = p.k === 's' ? B.SM : B.CM; });
      return true;
    } catch (e) { return false; }
  }
  var M = store.get('match', null);
  if (!validMatch(M)) M = R.newMatch(SET.mode, SET);
  var PLAY = null;               /* "How do you want to play?" (at the end) */
  function saveMatch() { if (T) return; store.set('match', M); if (PLAY) PLAY.draw(); }
  var best = store.get('best', null);
  var T = null;                  /* a game on several phones is on (near the end); M is then the position on the screen, not the own match */

  /* ------------------------------------------------------------------ names + colours */
  function isCpu(i) { return !T && M.mode === 'cpu' && i === 1; }
  /* one person; i = 0 is the first */
  function person(i) {
    if (T) return EDUTable.name(i);
    if (isCpu(i)) return EDU.t('computer');
    var n = (M.names || SET.names)[i];
    return n && n.trim() ? n.trim() : M.mode === 'practice' ? EDU.t('you') : EDU.t('player_n', { n: EDU.fmt(i + 1) });
  }
  /* one of the two parties: one person or a pair */
  function nameOf(i) { return M.seat.filter(function (s, k) { return k % 2 === i && M.seat.indexOf(s) === k; }).map(person).join(' + '); }
  function onTurn(step) { return person(M.seat[step]); }
  function colWord(k) { return EDU.t(k === 'w' ? 'c_white' : k === 'b' ? 'c_black' : 'c_queen'); }

  /* ------------------------------------------------------------------ canvas */
  var cv = $('#cv'), ctx = cv.getContext('2d'), bg = document.createElement('canvas');
  var S = 360, DPR = 1, KS = S / TOTAL;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function X(x) { return S / 2 + x * KS; }
  /* the board may be turned by quarter turns, so that whoever plays sits at the bottom. Only the picture and the touches turn, never the game */
  var VQ = 0, turning = 0, NOTURN = { '1': 0, '2': 1, '-1': 2, '-2': 3 };
  function turned(x, y) { return VQ === 1 ? [-y, x] : VQ === 2 ? [-x, -y] : VQ === 3 ? [y, -x] : [x, y]; }
  function V(x, y) { var r = turned(x, y); return [X(r[0]), X(r[1])]; }
  function toBoard(px, py) {
    var x = (px - S / 2) / KS, y = (py - S / 2) / KS;
    return VQ === 1 ? { x: y, y: -x } : VQ === 2 ? { x: -x, y: -y } : VQ === 3 ? { x: -y, y: x } : { x: x, y: y };
  }
  function side() { return R.sideOf(M.board.turn, M); }
  /* player 2 of two people aims in the screen's directions; with the board turned these are the other way round */
  function sign() { return side() === -1 && VQ === 2 ? -1 : 1; }
  function turnsBoard() { return M.mode === 'pvp' && (SET.turn === null ? M.n > 2 : SET.turn); }
  function setView() {
    if (phase === 'moving' || phase === 'cpu') return;
    var s = T ? (T.me >= 0 ? M.sides[M.seat.indexOf(T.me)] : 1) : !turnsBoard() ? 1 : M.board.over ? null : side(), q = s === null ? VQ : NOTURN[s], by = ((VQ - q) % 4 + 5) % 4 - 1;
    if (q === VQ) return;
    VQ = q;
    if (T || still() || !cv.animate || !cv.offsetWidth) return;
    turning = performance.now() + 420;
    cv.animate([{ transform: 'rotate(' + by * 90 + 'deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
  }
  function still() { return reduce || fast || document.hidden; }

  function size() {
    var box = $('#stage'), w = box.clientWidth || 360;
    var fsOn = document.fullscreenElement === $('#play') || document.webkitFullscreenElement === $('#play');
    var vh = window.innerHeight || 800, hMax = fsOn ? vh - (window.innerWidth >= 980 ? 110 : 260) : vh;   /* the free height is in the style: .cr-stage */
    S = Math.max(160, Math.floor(Math.min(w, 660, hMax)));      /* never wider than its place: the style would make it narrower, but not lower */
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(S * DPR); cv.height = Math.round(S * DPR);
    cv.style.width = S + 'px'; cv.style.height = S + 'px';
    cv.style.marginInline = 'auto';
    KS = S / TOTAL;
    $('#end').classList.toggle('tight', S < 300);
    drawBg();
  }

  function drawBg() {
    bg.width = cv.width; bg.height = cv.height;
    var g = bg.getContext('2d'), dark = EDU.theme() === 'dark';
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    var k = KS, c = S / 2, half = B.HALF * k;
    /* frame */
    var fr = g.createLinearGradient(0, 0, S, S);
    fr.addColorStop(0, dark ? '#4a2a14' : '#6b3d1e'); fr.addColorStop(0.5, dark ? '#5c3519' : '#83502a'); fr.addColorStop(1, dark ? '#3d2210' : '#5a3218');
    g.fillStyle = fr; roundRect(g, 0, 0, S, S, Math.max(8, 2.2 * k)); g.fill();
    /* playing surface */
    var sf = g.createRadialGradient(c, c, half * 0.2, c, c, half * 1.45);
    sf.addColorStop(0, dark ? '#e2c995' : '#f6e3b8'); sf.addColorStop(1, dark ? '#c9ab72' : '#e8cc93');
    g.fillStyle = sf; g.fillRect(c - half, c - half, 2 * half, 2 * half);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, 0.25 * k); g.strokeRect(c - half, c - half, 2 * half, 2 * half);
    var ink = '#1d1d1d', red = '#c62828', lw = Math.max(1, 0.4 * k), thin = Math.max(0.8, 0.15 * k);
    /* base lines + base circles, on all four sides (rotate by 90°) */
    for (var r = 0; r < 4; r++) {
      g.save(); g.translate(c, c); g.rotate(r * Math.PI / 2);
      var y1 = (B.HALF - B.BASE_OUT) * k, y2 = (B.HALF - B.BASE_OUT - B.BASE_GAP) * k, xb = B.BASE_X * k;
      g.strokeStyle = ink; g.lineWidth = lw;
      g.beginPath(); g.moveTo(-xb, y1); g.lineTo(xb, y1); g.moveTo(-xb, y2); g.lineTo(xb, y2); g.stroke();
      [-1, 1].forEach(function (sx) {
        g.beginPath(); g.arc(sx * xb, (y1 + y2) / 2, B.CIRCLE_R * k, 0, Math.PI * 2); g.fillStyle = sf; g.fill();
        g.lineWidth = thin; g.stroke();
        g.beginPath(); g.arc(sx * xb, (y1 + y2) / 2, 1.27 * k, 0, Math.PI * 2); g.fillStyle = red; g.fill();
      });
      /* arrow on the diagonal: from 15.25 cm to 41.95 cm out, head pointing to the centre, arch near the pocket */
      g.rotate(Math.PI / 4);
      var a0 = B.ARROW_IN * k, a1 = B.ARROW_OUT * k;
      g.strokeStyle = ink; g.lineWidth = thin * 1.3;
      g.beginPath(); g.moveTo(0, a0); g.lineTo(0, a1); g.stroke();
      g.beginPath(); g.moveTo(-0.9 * k, a0 + 1.4 * k); g.lineTo(0, a0); g.lineTo(0.9 * k, a0 + 1.4 * k); g.stroke();
      g.beginPath(); g.arc(0, a1 - 3.175 * k, 3.175 * k, Math.PI * 0.15, Math.PI * 0.85, true); g.stroke();
      g.restore();
    }
    /* centre: outer circle 17 cm, centre circle 3.18 cm (red) */
    g.strokeStyle = ink; g.lineWidth = lw;
    g.beginPath(); g.arc(c, c, B.OUTER_R * k, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(c, c, B.CIRCLE_R * k, 0, Math.PI * 2); g.fillStyle = red; g.fill(); g.lineWidth = thin; g.stroke();
    /* pockets */
    P.POCKETS.forEach(function (pk) {
      g.beginPath(); g.arc(X(pk[0]), X(pk[1]), B.PR * k, 0, Math.PI * 2);
      var pg = g.createRadialGradient(X(pk[0]), X(pk[1]), 0, X(pk[0]), X(pk[1]), B.PR * k);
      pg.addColorStop(0, '#000'); pg.addColorStop(1, '#2a2a2a');
      g.fillStyle = pg; g.fill(); g.strokeStyle = '#7a5a2e'; g.lineWidth = Math.max(1, 0.3 * k); g.stroke();
    });
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }

  var COIN = {
    w: ['#fffaf0', '#e9dcc0', '#b9a37a'], b: ['#4a4a4a', '#1e1e1e', '#000'], q: ['#ff6b6b', '#c62828', '#7f1414'], s: ['#ffffff', '#dfe7f2', '#2f5e9e']
  };
  function coin(p, alpha) {
    var at = V(p.x, p.y), x = at[0], y = at[1], r = p.r * KS, c = COIN[p.k];
    ctx.save(); if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x + r * 0.12, y + r * 0.16, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
    var gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.1); ctx.strokeStyle = c[2]; ctx.stroke();
    ctx.lineWidth = Math.max(0.7, r * 0.07); ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * 0.6;
    ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    if (p.k === 's') {
      ctx.globalAlpha = (alpha === undefined ? 1 : alpha);
      ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, Math.PI * 2); ctx.fillStyle = c[2]; ctx.fill();
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.07, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* first thing the striker would touch along the aim line: a piece or a cushion (straight-line guide) */
  function rayCast(s, dx, dy) {
    var best = { t: Infinity }, WL = B.HALF - s.r;
    M.board.pieces.forEach(function (p) {
      if (!p.on || p === s) return;
      var fx = s.x - p.x, fy = s.y - p.y, rr = s.r + p.r, bq = fx * dx + fy * dy, cq = fx * fx + fy * fy - rr * rr, disc = bq * bq - cq;
      if (disc < 0) return;
      var t = -bq - Math.sqrt(disc);
      if (t > 0.01 && t < best.t) best = { t: t, p: p };
    });
    [[dx < 0 ? -WL : WL, 'x'], [dy < 0 ? -WL : WL, 'y']].forEach(function (w) {
      var d = w[1] === 'x' ? dx : dy, o = w[1] === 'x' ? s.x : s.y;
      if (Math.abs(d) < 1e-9) return;
      var t = (w[0] - o) / d;
      if (t > 0.01 && t < best.t) best = { t: t, wall: w[1] };
    });
    return best;
  }

  /* with 3 or 4 people: the names on the frame, each where that person sits */
  var FONT = '';
  function drawPlaces() {
    if (M.n < 3 || M.mode !== 'pvp') return;
    var b = M.board, px = Math.max(11, Math.min(17, FR * KS * 0.5)), mid = B.HALF + FR / 2;
    if (!FONT) FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';
    M.seat.forEach(function (s, k) {
      var on = !b.over && M.seat[b.turn] === s, sd = M.sides[k]; if (M.seat.indexOf(s) !== k) return;
      var at = sd === 1 ? V(0, mid) : sd === -1 ? V(0, -mid) : V(sd === 2 ? mid : -mid, 0), dx = at[0] - S / 2, dy = at[1] - S / 2, max = B.HALF * KS * 1.3, nm = person(s), w, l;
      ctx.save(); ctx.translate(at[0], at[1]);
      ctx.rotate(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? -Math.PI / 2 : Math.PI / 2) : dy < 0 && !T && !turnsBoard() ? Math.PI : 0);
      ctx.font = '700 ' + px + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (l = Array.from(nm); l.length > 2 && ctx.measureText(nm).width > max;) { l.pop(); nm = l.join('') + '…'; }
      w = ctx.measureText(nm).width + px * 2.5;
      ctx.fillStyle = on ? '#ffc247' : 'rgba(0,0,0,.42)'; roundRect(ctx, -w / 2, -px * 0.8, w, px * 1.6, px * 0.8); ctx.fill();
      ctx.beginPath(); ctx.arc(-w / 2 + px * 0.95, 0, px * 0.42, 0, Math.PI * 2); ctx.fillStyle = b.colors[k % 2] === 'w' ? '#fffaf0' : '#1e1e1e'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = b.colors[k % 2] === 'w' ? '#6b5a3a' : '#c9c9c9'; ctx.stroke();
      ctx.fillStyle = on ? '#241500' : '#ffffff'; ctx.fillText(nm, px * 0.5, px * 0.06);
      ctx.restore();
    });
  }

  var effects = [], trails = null;
  function draw(now) {
    now = now || performance.now();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bg, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var b = M.board, s = R.striker(b), at;
    drawPlaces();
    if (trails && SET.paths) {
      Object.keys(trails).forEach(function (id) {
        var tr = trails[id]; if (tr.pts.length < 2) return;
        ctx.strokeStyle = tr.k === 's' ? 'rgba(47,94,158,.75)' : tr.k === 'q' ? 'rgba(198,40,40,.75)' : tr.k === 'b' ? 'rgba(0,0,0,.6)' : 'rgba(120,90,40,.75)';
        ctx.lineWidth = Math.max(1, 0.35 * KS); ctx.setLineDash(tr.k === 's' ? [5, 4] : []);
        ctx.beginPath();
        for (var i = 0; i < tr.pts.length; i++) { at = V(tr.pts[i][0], tr.pts[i][1]); if (i) ctx.lineTo(at[0], at[1]); else ctx.moveTo(at[0], at[1]); }
        ctx.stroke(); ctx.setLineDash([]);
      });
    }
    b.pieces.forEach(function (p) { if (p.on && p.k !== 's') coin(p); });
    var aiming = phase === 'aim' && !b.over && s.on;
    if (aiming || phase === 'cpu') {
      /* glow on the striker of the player to move */
      at = V(s.x, s.y); ctx.beginPath(); ctx.arc(at[0], at[1], s.r * KS * 1.55, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,170,40,.28)'; ctx.fill();
    }
    if (s.on) coin(s);
    if (((aiming && humanTurn()) || phase === 'cpu') && s.on) drawAim(s);
    /* pocket rings */
    effects = effects.filter(function (e) { return now - e.t0 < 500; });
    effects.forEach(function (e) {
      var f = (now - e.t0) / 500;
      at = V(e.x, e.y); ctx.beginPath(); ctx.arc(at[0], at[1], (B.PR + f * 4) * KS, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,200,60,' + (1 - f).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.stroke();
    });
  }
  function drawAim(s) {
    var d = P.dir(side(), aim.angle), pw = aim.power, u = turned(d.x, d.y), at = V(s.x, s.y), x0 = at[0], y0 = at[1];
    function move(x, y) { var p = V(x, y); ctx.moveTo(p[0], p[1]); }
    function line(x, y) { var p = V(x, y); ctx.lineTo(p[0], p[1]); }
    if (SET.guide) {
      var hit = rayCast(s, d.x, d.y), t = Math.min(hit.t, 80);
      var hx = s.x + d.x * t, hy = s.y + d.y * t;
      ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(20,20,20,.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x0, y0); line(hx, hy); ctx.stroke(); ctx.setLineDash([]);
      if (hit.p) {
        at = V(hx, hy); ctx.beginPath(); ctx.arc(at[0], at[1], s.r * KS, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(47,94,158,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
        var nx = hit.p.x - hx, ny = hit.p.y - hy, nl = Math.sqrt(nx * nx + ny * ny) || 1;
        ctx.strokeStyle = 'rgba(198,40,40,.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); move(hit.p.x, hit.p.y); line(hit.p.x + nx / nl * 9, hit.p.y + ny / nl * 9); ctx.stroke();
      } else if (hit.wall) {
        var rx = hit.wall === 'x' ? -d.x : d.x, ry = hit.wall === 'y' ? -d.y : d.y;
        ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(20,20,20,.5)';
        ctx.beginPath(); move(hx, hy); line(hx + rx * 12, hy + ry * 12); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.restore();
    }
    /* power arrow behind the striker (slingshot) */
    if (pw > 0.01) {
      var L = s.r * KS + pw * MAX_PULL * KS;
      ctx.strokeStyle = pw > 0.8 ? '#d9480f' : pw > 0.5 ? '#e8a400' : '#2b8a3e'; ctx.lineWidth = Math.max(3, 0.7 * KS); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0 - u[0] * s.r * KS, y0 - u[1] * s.r * KS); ctx.lineTo(x0 - u[0] * L, y0 - u[1] * L); ctx.stroke(); ctx.lineCap = 'butt';
    }
  }

  /* ------------------------------------------------------------------ sound (Web Audio click, off by default) */
  var actx = null;
  function sound(kind, vol) {
    if (!SET.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'pocket' ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(kind === 'pocket' ? 220 : kind === 'wall' ? 380 : 1400, t);
      if (kind === 'pocket') o.frequency.exponentialRampToValueAtTime(90, t + 0.18);
      g.gain.setValueAtTime(Math.min(0.35, 0.05 + vol * 0.3), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'pocket' ? 0.22 : 0.06));
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.25);
    } catch (e) { }
  }

  /* ------------------------------------------------------------------ aiming state */
  var phase = 'aim';             /* aim | moving | cpu */
  var fast = false;              /* tests */
  var aim = { angle: 0, power: 0.6 };
  var lastEvents = null;
  function striker() { return R.striker(M.board); }
  function humanTurn() { return phase === 'aim' && !M.board.over && (T ? !T.now && !T.q.length && T.kinds[M.seat[M.board.turn]] === 'me' : !isCpu(M.board.turn)); }
  /* where the striker stands on the base line, as the player sees it: -21.91 ... 21.91 */
  function strikerX() { var s = striker(); return P.along(side(), s.x, s.y); }
  function putStriker(x) { var s = striker(), q = P.spot(side(), x); s.x = q[0]; s.y = q[1]; }

  function syncControls() {
    var g = sign(), x = striker().on ? Math.round(strikerX() / B.BASE_X * 100) * g || 0 : 0, a = aim.angle * g || 0;
    $('#pos').value = x;
    $('#pos-out').textContent = EDU.fmt(x);
    $('#angle').value = a;
    $('#angle-out').textContent = EDU.fmt(a, { maximumFractionDigits: 1 }) + '°';
    $('#power').value = Math.round(aim.power * 100);
    $('#power-out').textContent = EDU.fmt(Math.round(aim.power * 100)) + '%';
    $('#meter').style.width = Math.round(aim.power * 100) + '%';
    var dis = !humanTurn();
    ['#pos', '#angle', '#power', '#strike'].forEach(function (id) { $(id).disabled = dis; });
    cv.setAttribute('data-phase', M.board.over ? 'over' : T && dis && phase === 'aim' ? 'wait' : phase);
    cv.setAttribute('data-turn', String(M.board.turn));
  }
  function moveStriker(x) {
    var b = M.board, fx = P.fitStriker(b.pieces, side(), R.r2(x));
    if (fx === null) return;
    putStriker(fx); b.strikerX[b.turn] = fx;
  }
  function setAngle(a) { aim.angle = Math.round(EDU.clamp(a, -88, 88) * 2) / 2; }
  function setPower(p) { aim.power = EDU.clamp(p, 0, 1); }

  $('#pos').addEventListener('input', function () { if (!humanTurn()) return; moveStriker(Number(this.value) / 100 * B.BASE_X * sign()); syncControls(); draw(); });
  $('#angle').addEventListener('input', function () { if (!humanTurn()) return; setAngle(Number(this.value) * sign()); syncControls(); draw(); });
  $('#power').addEventListener('input', function () { if (!humanTurn()) return; setPower(Number(this.value) / 100); syncControls(); draw(); });
  $('#strike').addEventListener('click', function () { if (humanTurn()) strike(); });

  /* pointer: drag the striker along the base line, pull back from it like a slingshot, or tap the board to aim */
  var drag = null;
  function evPos(e) { var r = cv.getBoundingClientRect(); return toBoard((e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height); }
  cv.addEventListener('pointerdown', function (e) {
    if (!humanTurn() || performance.now() < turning) return;
    var p = evPos(e), s = striker(), dx = p.x - s.x, dy = p.y - s.y;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { }
    if (Math.sqrt(dx * dx + dy * dy) < s.r * 2.3) drag = { mode: 'grab', x0: p.x, y0: p.y, sx: strikerX() };
    else { drag = { mode: 'point' }; pointAt(p); }
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || !humanTurn()) return;
    var p = evPos(e), s = striker(), sd = side(), upright = Math.abs(sd) === 1;
    if (drag.mode === 'point') { pointAt(p); return; }
    var ax = p.x - drag.x0, ay = p.y - drag.y0, mx = P.along(sd, ax, ay), my = upright ? ay : ax;      /* along the base line and away from it */
    if (drag.mode === 'grab' && Math.sqrt(mx * mx + my * my) > 1.2) drag.mode = Math.abs(my) < Math.abs(mx) * 0.7 ? 'slide' : 'pull';
    if (drag.mode === 'slide') {
      if (Math.abs(upright ? p.y - s.y : p.x - s.x) > 4.5) drag.mode = 'pull';
      else { moveStriker(drag.sx + mx); syncControls(); draw(); return; }
    }
    if (drag.mode === 'pull') {
      var vx = s.x - p.x, vy = s.y - p.y, L = Math.sqrt(vx * vx + vy * vy);
      if (L > 0.5) setAngle(P.angleOf(sd, vx, vy));
      setPower(L < 1.5 ? 0 : Math.min(1, (L - 1.5) / MAX_PULL));
      syncControls(); draw();
    }
  });
  function endDrag(e, cancel) {
    if (!drag) return;
    var m = drag.mode; drag = null;
    if (!cancel && m === 'pull' && humanTurn() && aim.power >= 0.04) strike();
  }
  cv.addEventListener('pointerup', function (e) { endDrag(e, false); });
  cv.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  function pointAt(p) {
    var s = striker(), vx = p.x - s.x, vy = p.y - s.y;
    if (vx * vx + vy * vy < 0.5) return;
    setAngle(P.angleOf(side(), vx, vy)); syncControls(); draw();
  }
  cv.addEventListener('keydown', function (e) {
    if (!humanTurn()) return;
    var big = (e.shiftKey ? 5 : 1) * sign(), used = true;
    if (e.key === 'ArrowLeft') moveStriker(strikerX() - 0.5 * big);
    else if (e.key === 'ArrowRight') moveStriker(strikerX() + 0.5 * big);
    else if (e.key === 'ArrowUp') setAngle(aim.angle + big);
    else if (e.key === 'ArrowDown') setAngle(aim.angle - big);
    else if (e.key === '+' || e.key === '=' || e.key === 'PageUp') setPower(aim.power + 0.05);
    else if (e.key === '-' || e.key === '_' || e.key === 'PageDown') setPower(aim.power - 0.05);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); strike(); return; }
    else used = false;
    if (used) { e.preventDefault(); syncControls(); draw(); }
  });

  /* ------------------------------------------------------------------ shooting + animation */
  var W = null, raf = 0, acc = 0, lastT = 0, evSeen = 0;
  function startShot(angle, power) {
    var b = M.board, d = P.dir(side(), angle);
    W = P.world(b.pieces);
    P.fire(W, d.x, d.y, power);
    evSeen = 0;
    trails = {};
    b.pieces.forEach(function (p) { if (p.on) trails[p.id] = { k: p.k, pts: [[p.x, p.y]] }; });
    phase = 'moving';
    syncControls();
  }
  function strike() {
    if (!humanTurn() || aim.power < 0.01) return;
    if (T) { tbStrike(); return; }
    startShot(aim.angle, aim.power);
    $('#msg').textContent = ''; $('#msg').className = 'cr-msg';
    acc = 0; lastT = performance.now();
    loop();
  }
  function stepOnce() {
    var moving = P.step(W);
    if (trails && W.steps % 2 === 0) M.board.pieces.forEach(function (p) {
      var tr = trails[p.id]; if (!tr || !p.on) return;
      var l = tr.pts[tr.pts.length - 1];
      if (Math.abs(l[0] - p.x) + Math.abs(l[1] - p.y) > 0.3) tr.pts.push([p.x, p.y]);
    });
    for (; evSeen < W.ev.length; evSeen++) {
      var e = W.ev[evSeen];
      if (e.type === 'pocket') { if (!reduce) effects.push({ x: P.POCKETS[e.pocket][0], y: P.POCKETS[e.pocket][1], t0: performance.now() }); sound('pocket', 0.6); if (trails && trails[e.id]) trails[e.id].pts.push([e.x === undefined ? P.POCKETS[e.pocket][0] : P.POCKETS[e.pocket][0], P.POCKETS[e.pocket][1]]); }
      else if (e.type === 'hit') sound('hit', Math.min(1, e.vn / 300));
      else if (e.type === 'wall' && e.vn > 20) sound('wall', Math.min(1, e.vn / 400));
    }
    return moving;
  }
  function loop() {
    if (raf) return;
    raf = requestAnimationFrame(function frame(now) {
      raf = 0;
      if (phase === 'moving' && W) {
        acc += Math.min(T ? 0.5 : 0.1, (now - lastT) / 1000); lastT = now;      /* several phones: a slow one keeps up with the others */
        var n = 0, moving = true;
        while (acc >= P.K.DT && n < (T ? 200 : 8)) { moving = stepOnce(); acc -= P.K.DT; n++; if (!moving) break; }
        if (!moving) { draw(now); settle(); return; }
      }
      draw(now);
      if (phase === 'moving' || effects.length || cpuAnim) raf = requestAnimationFrame(frame);
    });
  }
  /* everything at rest: apply the rules */
  function settle() {
    lastEvents = W.ev.slice();
    if (T) { W = null; tbRest(); return; }
    var who = M.board.turn, res = R.resolve(M, W.ev);
    W = null;
    phase = 'aim';
    aim.power = Math.min(aim.power, 1);
    showResult(res, who);
    saveMatch();
    renderAll();
    if (effects.length) loop();
    maybeCpu();
  }

  /* ------------------------------------------------------------------ messages */
  function showResult(res, who) {
    var parts = [], good = false, bad = false, nm = onTurn(who);
    res.msgs.forEach(function (m) {
      var k = m[0], v = m[1] || {};
      switch (k) {
        case 'own_coin': if (!M.board.over) parts.push(EDU.t('m_own', { name: nm })); good = true; break;
        case 'opp_coin': parts.push(EDU.t('m_opp')); bad = true; break;
        case 'foul_striker': parts.push(EDU.t('m_foul')); bad = true; break;
        case 'foul_striker_p': parts.push(EDU.t('m_foul_p')); bad = true; break;
        case 'coin_back': parts.push(EDU.t(v.k === 'w' ? 'm_back_w' : v.k === 'b' ? 'm_back_b' : 'm_back_q')); break;
        case 'queen_cover_next': parts.push(EDU.t('m_queen_next')); good = true; break;
        case 'queen_covered': parts.push(EDU.t('m_queen_cov')); good = true; break;
        case 'queen_not_covered': parts.push(EDU.t('m_queen_not')); bad = true; break;
        case 'queen_early': parts.push(EDU.t('m_queen_early')); break;
        case 'queen_back_foul': parts.push(EDU.t('m_queen_foul')); break;
        case 'last_needs_queen': parts.push(EDU.t(v.k === 'w' ? 'm_last_w' : 'm_last_b')); break;
        case 'break_again': parts.push(EDU.t('m_break_again', { n: EDU.fmt(v.n) })); break;
        case 'break_pass': parts.push(EDU.t('m_break_pass')); break;
        case 'p_in': parts.push(EDU.t('m_p_in', { n: EDU.fmt(v.n) })); good = true; break;
        case 'p_queen': break;
      }
    });
    if (!parts.length && !(good && M.board.over)) parts.push(EDU.t(M.mode === 'practice' ? 'm_p_none' : 'm_none'));
    var el = $('#msg');
    el.textContent = parts.join(' ');
    el.className = 'cr-msg' + (bad ? ' bad' : good ? ' good' : '');
    el.setAttribute('data-keys', res.msgs.map(function (m) { return m[0]; }).join(','));
    M.lastMsg = { text: res.msgs, who: who, good: good, bad: bad };
  }
  function restoreMsg() {
    if (T) { tbMsg(); return; }
    var lm = M.lastMsg;
    if (!lm || !lm.text) { $('#msg').textContent = ''; return; }
    showResult({ msgs: lm.text }, lm.who);
  }

  /* ------------------------------------------------------------------ computer turn (thinks in small time slices) */
  var cpuTimer = 0, cpuAnim = null, rnd = Math.random;
  function maybeCpu() {
    if (M.board.over || phase !== 'aim' || !(T ? T.kinds[M.seat[M.board.turn]] === 'cpu' : M.mode === 'cpu' && M.board.turn === 1)) return;
    phase = 'cpu'; syncControls(); renderStatus();
    $('#thinking').hidden = false;
    M.opts.level = M.opts.level || SET.level;
    var plan = R.aiPlan(M);
    clearTimeout(cpuTimer);
    cpuTimer = setTimeout(function slice() {
      var t0 = performance.now(), more = true;
      while (more && (document.hidden || performance.now() - t0 < 12)) more = R.aiStep(M, plan);
      if (more) { cpuTimer = setTimeout(slice, 0); return; }
      var pick = R.aiPick(M, plan, (T && API.rnd) || rnd);
      $('#thinking').hidden = true;
      if (T) tbCpu(pick); else animateCpu(pick);
    }, still() ? 0 : 350);
  }
  function animateCpu(pick) {
    var x0 = strikerX(), a0 = aim.angle, p0 = aim.power, ms = reduce ? 0 : T ? 650 : 900, t0 = performance.now();
    var fx = P.fitStriker(M.board.pieces, side(), pick.x);
    var x1 = fx === null ? x0 : fx;
    cpuAnim = function (now) {
      var f = ms ? Math.min(1, (now - t0) / ms) : 1, e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      putStriker(x0 + (x1 - x0) * e); aim.angle = a0 + (pick.ang - a0) * e; aim.power = p0 + (pick.power - p0) * e;
      if (f >= 1) {
        cpuAnim = null; putStriker(x1); M.board.strikerX[M.board.turn] = x1; aim.angle = pick.ang; aim.power = pick.power;
        if (phase !== 'cpu') return;
        startShot(pick.ang, pick.power); acc = 0; lastT = performance.now();
      }
    };
    (function tickCpu() {
      if (!cpuAnim) { loop(); return; }
      cpuAnim(performance.now()); draw(); syncControls();
      if (cpuAnim) requestAnimationFrame(tickCpu); else loop();
    })();
  }
  function stopCpu() { clearTimeout(cpuTimer); cpuAnim = null; $('#thinking').hidden = true; if (phase === 'cpu') phase = 'aim'; }

  /* ------------------------------------------------------------------ rendering */
  function renderStatus() {
    var b = M.board, st = $('#status'), turn = b.turn;
    if (M.over) st.textContent = matchOverText();
    else if (b.over) st.textContent = EDU.t('st_board_over', { b: EDU.fmt(M.boardNo) });
    else if (M.mode === 'practice') st.textContent = EDU.t('st_practice', { n: EDU.fmt(b.shots) });
    else {
      var c = b.colors[turn % 2], i = M.seat[turn];
      st.textContent = (T && T.kinds[i] === 'me' ? EDUTable.tr('your') + ' ' : '') + EDU.t(c === 'w' ? 'st_turn_w' : 'st_turn_b', { name: person(i) }) +
        (b.queen.st === 'pending' && b.queen.by === c ? ' ' + EDU.t('st_cover') : '') + (!b.breakDone ? ' ' + EDU.t('st_break') : '') +
        (T && EDUTable.tag(i) === EDUTable.tr('auto') ? ' · ' + EDUTable.tr('auto') : '');
    }
    st.setAttribute('data-turn', String(turn));
  }
  function matchOverText() {
    if (M.mode === 'practice') return EDU.t('p_done', { n: EDU.fmt(M.board.shots) });
    if (M.winner === -1) return EDU.t('match_draw', { a: EDU.fmt(M.scores[0]), b: EDU.fmt(M.scores[1]) });
    return EDU.t('match_won', { name: nameOf(M.winner), a: EDU.fmt(Math.max(M.scores[0], M.scores[1])), b: EDU.fmt(Math.min(M.scores[0], M.scores[1])) });
  }
  function renderScore() {
    var b = M.board, practice = M.mode === 'practice';
    $('#pl1').hidden = practice;
    $('#scorebar').style.gridTemplateColumns = practice ? 'minmax(0, 1fr)' : '';
    [0, 1].forEach(function (i) {
      var c = b.colors[i];
      $('#nm' + i).textContent = nameOf(i);
      $('#dot' + i).className = 'cr-dot ' + (practice ? 'n' : c);
      $('#pl' + i).classList.toggle('turn', !b.over && b.turn % 2 === i && !practice);
      if (practice) {
        $('#pts0').textContent = EDU.fmt(b.shots);
        $('#sub0').textContent = EDU.t('p_left', { n: EDU.fmt(R.onBoard(b, 'w') + R.onBoard(b, 'b') + R.onBoard(b, 'q')) }) +
          (best ? ' · ' + EDU.t('p_best', { n: EDU.fmt(best) }) : '');
      } else {
        $('#pts' + i).textContent = EDU.fmt(M.scores[i]);
        var q = b.queen.by === c && b.queen.st === 'covered' ? ' · ' + EDU.t('queen_badge') : '';
        $('#sub' + i).textContent = EDU.t(c === 'w' ? 'left_w' : 'left_b', { n: EDU.fmt(R.onBoard(b, c)) }) + q + (T ? tbTag(i) : '');
      }
      $('#pts' + i).setAttribute('data-v', practice ? b.shots : M.scores[i]);
    });
  }
  function renderEnd() {
    var b = M.board, box = $('#end');
    box.hidden = !b.over;
    if (!b.over) return;
    var h = $('#end-h'), p = $('#end-p');
    if (M.mode === 'practice') {
      h.textContent = EDU.t('p_done', { n: EDU.fmt(b.shots) });
      p.textContent = EDU.t('p_best', { n: EDU.fmt(best || b.shots) });
    } else {
      var r = b.result;
      h.textContent = M.over ? matchOverText() : EDU.t('board_won', { name: nameOf(r.winner), b: EDU.fmt(M.boardNo) });
      p.textContent = EDU.t('board_pts', { c: EDU.fmt(r.coins), q: EDU.fmt(r.queen), pts: EDU.fmt(r.pts) }) + (r.noQueenPts ? ' ' + EDU.t('no_queen_pts') : '');
    }
    $('#next-board').hidden = M.over;
    $('#again').hidden = !M.over;
  }
  function renderBoards() {
    var tb = $('#boards'), cfg = R.MATCH[M.opts.match];
    tb.innerHTML = '';
    if (M.mode === 'practice') {
      $('#target').textContent = EDU.t('t_practice');
      $('#boards-wrap').hidden = true; return;
    }
    $('#boards-wrap').hidden = false;
    $('#target').textContent = EDU.t('t_' + M.opts.match) + ' ' + EDU.t('t_board', { b: EDU.fmt(M.boardNo) });
    M.boards.forEach(function (r, i) {
      tb.appendChild(EDU.el('tr', {}, EDU.el('td', { text: EDU.fmt(i + 1) }), EDU.el('td', { class: 'no-i18n', text: nameOf(r.winner) }),
        EDU.el('td', { class: 'num', text: EDU.fmt(r.pts) })));
    });
    tb.appendChild(EDU.el('tr', {}, EDU.el('td', { colspan: '2', style: { fontWeight: '700' }, text: EDU.t('total') + ': ' + nameOf(0) + ' – ' + nameOf(1) }),
      EDU.el('td', { class: 'num', style: { fontWeight: '700' }, text: EDU.fmt(M.scores[0]) + ' – ' + EDU.fmt(M.scores[1]) })));
    void cfg;
  }
  function f2(v) { return EDU.fmt(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function renderPhys() {
    var dl = $('#phys'), ev = lastEvents;
    $('#phys-none').hidden = !!ev; dl.hidden = !ev;
    if (!ev) return;
    dl.innerHTML = '';
    function row(k, v) { dl.appendChild(EDU.el('dt', { text: EDU.t(k) })); dl.appendChild(EDU.el('dd', { text: v })); }
    function head(k, vars) { dl.appendChild(EDU.el('div', { class: 'head', text: EDU.t(k, vars) })); }
    var fire = ev[0] && ev[0].type === 'fire' ? ev[0] : null;
    if (fire) row('ph_speed', f2(fire.v / 100) + ' m/s');
    var hit = null, wall = null;
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (!hit && e.type === 'hit' && (e.ka === 's' || e.kb === 's')) hit = e;
      if (!wall && e.type === 'wall' && e.k === 's') wall = e;
    }
    if (hit) {
      var sIsA = hit.ka === 's', ms = sIsA ? hit.ma : hit.mb, mc = sIsA ? hit.mb : hit.ma, kc = sIsA ? hit.kb : hit.ka;
      var s0 = sIsA ? hit.a0 : hit.b0, s1 = sIsA ? hit.a1 : hit.b1, c0 = sIsA ? hit.b0 : hit.a0, c1 = sIsA ? hit.b1 : hit.a1;
      var L = function (v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1]); };
      head('ph_hit', { what: colWord(kc) });
      row('ph_masses', EDU.fmt(ms) + ' g : ' + EDU.fmt(mc) + ' g');
      row('ph_s_before', f2(L(s0) / 100) + ' m/s');
      row('ph_s_after', f2(L(s1) / 100) + ' m/s');
      row('ph_c_after', f2(L(c1) / 100) + ' m/s');
      var p0 = [ms * s0[0] + mc * c0[0], ms * s0[1] + mc * c0[1]], p1 = [ms * s1[0] + mc * c1[0], ms * s1[1] + mc * c1[1]];
      row('ph_p_before', f2(L(p0) / 100) + ' g·m/s');
      row('ph_p_after', f2(L(p1) / 100) + ' g·m/s');
      var k0 = ms * L(s0) * L(s0) + mc * L(c0) * L(c0), k1 = ms * L(s1) * L(s1) + mc * L(c1) * L(c1);
      row('ph_energy', EDU.fmt(k0 ? Math.round(k1 / k0 * 100) : 0) + '%');
    }
    if (wall) {
      var vertical = wall.side >= 3;
      var ain = Math.atan2(Math.abs(vertical ? wall.vin[0] : wall.vin[1]), Math.abs(vertical ? wall.vin[1] : wall.vin[0])) / P.DEG;
      var aout = Math.atan2(Math.abs(vertical ? wall.vout[0] : wall.vout[1]), Math.abs(vertical ? wall.vout[1] : wall.vout[0])) / P.DEG;
      head('ph_wall');
      row('ph_in', EDU.fmt(ain, { maximumFractionDigits: 1 }) + '°');
      row('ph_out', EDU.fmt(aout, { maximumFractionDigits: 1 }) + '°');
    }
    if (!hit && !wall) row('ph_nohit', '–');
  }
  function renderSettings() {
    var pvp = SET.mode === 'pvp', n = pvp ? SET.n : 2;
    ['pvp', 'cpu', 'practice'].forEach(function (m) { $('#mode-' + m).setAttribute('aria-pressed', String(SET.mode === m && n === 2)); });
    [3, 4].forEach(function (k) { $('#mode-n' + k).setAttribute('aria-pressed', String(n === k)); $('#mode-n' + k).textContent = EDU.t('mode_n', { n: EDU.fmt(k) }); });
    LEVELS.forEach(function (l) { $('#lvl-' + l).setAttribute('aria-pressed', String(SET.level === l)); });
    $('#level-row').hidden = SET.mode !== 'cpu';
    $('#name2-f').hidden = !pvp; $('#name3-f').hidden = n < 3; $('#name4-f').hidden = n < 4;
    [1, 2, 3, 4].forEach(function (k) { $('#name' + k + '-l').textContent = k < 3 && n === 2 && !(pvp && SET.turn) ? EDU.t('name' + k) : EDU.t('name_n', { n: EDU.fmt(k) }); });
    $('#pairs').hidden = n < 3; $('#pairs').textContent = n > 2 ? EDU.t(n === 3 ? 'pairs3' : 'pairs4') : '';
    $('#turn-row').hidden = !pvp; $('#turn-board').checked = SET.turn === null ? n > 2 : SET.turn;
    $('#match-f').hidden = SET.mode === 'practice';
    $('#qf-row').hidden = SET.mode === 'practice';
    $('#match').value = SET.match;
    $('#queen-first').checked = SET.queenFirst;
    [1, 2, 3, 4].forEach(function (k) { $('#name' + k).placeholder = k === 1 && SET.mode === 'practice' ? EDU.t('you') : EDU.t('player_n', { n: EDU.fmt(k) }); });
    $('#guide').checked = SET.guide; $('#paths').checked = SET.paths; $('#sound').checked = SET.sound;
    var differs = SET.mode !== M.mode || (pvp && SET.n !== M.n) || (M.mode !== 'practice' && (SET.match !== M.opts.match || SET.queenFirst !== M.opts.queenFirst));
    $('#pending').hidden = !differs;
    $('#new-match').classList.toggle('btn-accent', differs);
  }
  function renderAll() {
    setView(); renderScore(); renderStatus(); renderEnd(); renderBoards(); renderPhys(); renderSettings(); syncControls(); draw();
  }

  /* ------------------------------------------------------------------ game panel */
  ['pvp', 'cpu', 'practice'].forEach(function (m) {
    $('#mode-' + m).addEventListener('click', function () { SET.mode = m; if (m === 'pvp') SET.n = 2; saveSettings(); renderSettings(); });
  });
  [3, 4].forEach(function (n) { $('#mode-n' + n).addEventListener('click', function () { SET.mode = 'pvp'; SET.n = n; saveSettings(); renderSettings(); }); });
  LEVELS.forEach(function (l) {
    $('#lvl-' + l).addEventListener('click', function () { SET.level = l; if (M.mode === 'cpu') { M.opts.level = l; saveMatch(); } saveSettings(); renderSettings(); });
  });
  $('#match').addEventListener('change', function () { SET.match = this.value; saveSettings(); renderSettings(); });
  $('#queen-first').addEventListener('change', function () { SET.queenFirst = this.checked; saveSettings(); renderSettings(); });
  ['name1', 'name2', 'name3', 'name4'].forEach(function (id, i) {
    $('#' + id).value = SET.names[i];
    $('#' + id).addEventListener('input', function () {
      SET.names[i] = this.value.slice(0, 20); saveSettings();
      M.names = SET.names.slice(); saveMatch(); renderScore(); renderStatus(); renderBoards(); renderEnd(); draw();
    });
  });
  $('#turn-board').addEventListener('change', function () { SET.turn = this.checked; saveSettings(); renderSettings(); setView(); syncControls(); draw(); });
  $('#guide').addEventListener('change', function () { SET.guide = this.checked; saveSettings(); draw(); });
  $('#paths').addEventListener('change', function () { SET.paths = this.checked; saveSettings(); draw(); });
  $('#sound').addEventListener('change', function () { SET.sound = this.checked; saveSettings(); if (SET.sound) sound('hit', 0.5); });

  function newMatch(ask) {
    var started = M.boards.length > 0 || M.board.shots > 0;
    if (ask && started && !M.over && !confirm(EDU.t('confirm_new'))) return false;
    stopCpu(); W = null; phase = 'aim'; lastEvents = null; trails = null;
    M = R.newMatch(SET.mode, SET); M.names = SET.names.slice(); M.lastMsg = null;
    aim = { angle: 0, power: 0.6 };
    $('#msg').textContent = ''; $('#msg').className = 'cr-msg';
    saveMatch(); renderAll(); maybeCpu();
    return true;
  }
  $('#new-match').addEventListener('click', function () { if (newMatch(true)) EDU.pane.reveal('#play'); });
  function way(m) { return function (n) { SET.mode = m; if (m === 'pvp') SET.n = n || 2; saveSettings(); renderSettings(); newMatch(false); }; }
  PLAY = EDUPlay({       /* shared/play.js */
    before: $('.cr-wrap'), ways: [{ id: 'one', n: [2, 4], counts: [2, 3, 4], pick: way('pvp') }, { id: 'cpu', pick: way('cpu') }],
    now: function () { return M.mode === 'pvp' ? 'one' : M.mode; }, count: function () { return M.mode === 'pvp' ? M.n : 0; }, begun: function () { return M.boards.length > 0 || M.board.shots > 0; }, over: function () { return M.over || (M.mode === 'practice' && M.board.over); }
  });
  $('#again').addEventListener('click', function () { newMatch(false); });
  $('#next-board').addEventListener('click', function () {
    if (T) { if (T.next) T.next(); return; }
    if (!R.nextBoard(M)) return;
    lastEvents = null; trails = null; aim = { angle: 0, power: 0.6 }; M.lastMsg = null;
    $('#msg').textContent = EDU.t('m_new_board', { name: onTurn(M.board.turn) }); $('#msg').className = 'cr-msg';
    saveMatch(); renderAll(); maybeCpu();
  });
  $('#fs').addEventListener('click', function () { EDU.fullscreen($('#play')); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { setTimeout(function () { size(); draw(); }, 60); });
  });

  /* practice best: fewest shots, kept on this device */
  var bestSeen = M.mode === 'practice' && M.board.over;
  var origRenderEnd = renderEnd;
  renderEnd = function () {
    if (M.mode === 'practice' && M.board.over && !bestSeen) {
      bestSeen = true;
      if (!best || M.board.shots < best) { best = M.board.shots; store.set('best', best); EDU.toast(EDU.t('p_new_best')); }
    }
    if (!(M.mode === 'practice' && M.board.over)) bestSeen = false;
    origRenderEnd();
  };

  EDU.onLang(function () { renderAll(); restoreMsg(); });
  EDU.onTheme(function () { drawBg(); draw(); });
  var rt = 0, lastW = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); draw(); }, 80); });
  if (window.ResizeObserver) new ResizeObserver(function () {
    var w = $('#stage').clientWidth; if (Math.abs(w - lastW) < 2) return; lastW = w;
    clearTimeout(rt); rt = setTimeout(function () { size(); draw(); }, 50);
  }).observe($('#stage'));

  if (!M.names) M.names = SET.names.slice();
  size();
  renderAll();
  restoreMsg();
  maybeCpu();

  /* ================================================================== several phones (shared/table.js)
     The host's page runs the game. A turn is ONE stroke, acts = [[place on the base line, angle, power]]. Where everything comes to rest is what the host's page works out
     with the rules (R.check): nobody else can send a result. The other phones work the same stroke out to show it; if a phone should end up a hair beside it, the coins
     glide to the host's places at the end.
       T.key   the position in the books, as JSON. It changes the moment a stroke is released: the stroke stands, even when the connection or the page goes away meanwhile
       M       the position on the screen. It follows stroke by stroke: T.now is being shown, T.q waits
       T.me    where this person sits (-1 = watches); T.kinds who plays each seat: 'me', 'cpu' (the host's page plays), 'away' */
  var own = null, fresh = true, tw = 0;
  function guest() { return !!(window.EDULive && EDULive.code()); }
  function tbEnter() {
    if (W) { while (stepOnce()) { /* the stroke of the own game comes to rest first */ } settle(); }
    stopCpu(); own = M; drag = null; phase = 'aim'; trails = null; effects = [];
    T = { key: '', kinds: [], me: -1, q: [], now: null, next: null, wait: 0, turn: '', aim: null };
    if (EDUTable.wait.late === 45000) EDUTable.wait.late = 90000;      /* watching a stroke and aiming takes longer than throwing a dice */
  }
  function tbSeat() {
    var i = T.kinds.indexOf('me'), k;
    for (k = 0; i < 0 && k < T.kinds.length; k++) if (EDUTable.tag(k) === EDUTable.tr('you')) i = k;
    if (i >= 0) T.me = i;      /* else they watch, or the computer plays for them at the moment: the board stays as they sit */
  }
  function tbTag(party) {
    var l = M.seat.filter(function (s, k) { return k % 2 === party; }); if (l.indexOf(T.me) >= 0) return ' · ' + EDUTable.tr('you');
    return M.n === 2 ? ' · ' + EDUTable.tag(l[0]) : '';
  }
  /* a stroke, checked by the rules, into the books */
  function book(acts) {
    var S = R.check(JSON.parse(T.key), acts); if (!S) return null;
    T.key = JSON.stringify(S); return { a: acts[0], k: S.k, to: T.key };
  }
  function tbMsg() {
    if (M.board.shots || M.board.over) { if (M.lastMsg) return showResult({ msgs: M.lastMsg.text }, M.lastMsg.who); }
    $('#msg').className = 'cr-msg'; $('#msg').textContent = M.boardNo > 1 ? EDU.t('m_new_board', { name: onTurn(M.board.turn) }) : '';
  }
  function tbShow(key) { M = R.unpack(JSON.parse(key)); phase = 'aim'; tbMsg(); renderAll(); }
  /* everything that waits or moves is over: the position in the books, at once */
  function tbJump() {
    var l = [T.now].concat(T.q); tw++; clearTimeout(T.wait); stopCpu(); W = null; drag = null; trails = null; effects = []; T.now = T.next = null; T.q = [];
    tbShow(T.key);
    l.forEach(function (j) { var d = j && j.done; if (d) { j.done = null; d(true); } });
    if (T) tbOn();
  }
  function tbOn() { if (T.q.length) pump(); else begin(); }
  /* the next stroke on the screen */
  function pump() {
    if (!T || !T.q.length) return;
    if (T.now) { if (T.next) { clearTimeout(T.wait); T.wait = setTimeout(T.next, 1500); } return; }      /* somebody has begun the next board already */
    if (fast || document.hidden || T.q.length > 2) { tbJump(); return; }
    var j = T.now = T.q.shift(); stopCpu(); setTimeout(function () { if (T && T.now === j && !T.next) tbJump(); }, 6000);      /* the browser draws nothing at the moment: the game goes on all the same */ $('#msg').textContent = ''; $('#msg').className = 'cr-msg';
    if (j.own) { startShot(j.a[1], j.a[2]); acc = 0; lastT = performance.now(); loop(); }
    else { phase = 'cpu'; syncControls(); animateCpu({ x: j.a[0], ang: j.a[1], power: j.a[2] }); }
  }
  /* the stroke on the screen has come to rest (from settle) */
  function tbRest() {
    var j = T.now, d = j.done, N;
    phase = 'moving'; j.done = null; if (d) d(true);      /* the host's position may arrive inside this call: load() */
    if (!T || T.now !== j) return;
    N = R.unpack(JSON.parse(j.to)); if (N.boardNo !== M.boardNo) tbBoard(j, N); else tbGlide(j, N);
  }
  function tbGlide(j, N) {
    var mv = [], at = {};
    N.board.pieces.forEach(function (p) { at[p.id] = p; });
    M.board.pieces.forEach(function (p) {
      var q = at[p.id], pk; if (p.k === 's' || (!p.on && !q.on)) return;
      if (!p.on) { pk = P.POCKETS[Math.max(0, p.pk)]; p.on = true; p.x = pk[0]; p.y = pk[1]; }      /* comes back out of a pocket */
      if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 0.01) mv.push([p, p.x, p.y, q.x, q.y]);
    });
    function end() { if (!T || T.now !== j) return; T.now = null; tbShow(j.to); if (effects.length) loop(); tbOn(); }
    phase = 'moving'; if (!mv.length) { end(); return; }
    var t0 = performance.now(), me = ++tw;
    (function f() {
      if (me !== tw) return; var p = still() ? 1 : Math.min(1, (performance.now() - t0) / 380), e = p * (2 - p);
      mv.forEach(function (m) { m[0].x = m[1] + (m[3] - m[1]) * e; m[0].y = m[2] + (m[4] - m[2]) * e; });
      draw(); if (p < 1) requestAnimationFrame(f); else end();
    })();
  }
  /* a board has ended and the match goes on: the card stands over the old board for a moment, then the new one is laid out */
  function tbBoard(j, N) {
    var r = N.boards[N.boards.length - 1];
    M.scores = N.scores.slice(); M.boards = N.boards.slice(); M.lastMsg = N.lastMsg; striker().on = false;
    M.board.over = true; M.board.result = { winner: r.winner, color: r.color, coins: r.coins, queen: r.queen, pts: r.pts, noQueenPts: r.noq };
    phase = 'aim'; tbMsg(); renderAll();
    T.next = function () { if (!T || T.now !== j) return; clearTimeout(T.wait); T.now = T.next = null; trails = null; tbShow(j.to); tbOn(); };
    T.wait = setTimeout(T.next, 7000); if (T.q.length) pump();
  }
  /* whose turn is it now? */
  function begin() {
    if (!T || T.now || T.q.length) return;
    var k = M.over ? '' : T.kinds[M.seat[M.board.turn]], z;
    if (k === 'cpu') { if (phase !== 'cpu') maybeCpu(); return; }
    if (phase === 'cpu') stopCpu();
    phase = 'aim';
    if (k === 'me' && T.turn !== T.key) { T.turn = T.key; aim = T.aim ? { angle: T.aim.angle, power: T.aim.power } : { angle: 0, power: 0.6 }; }
    renderAll();
    if (k !== 'me' || !fresh) return;
    /* the page was closed after the stroke was released and before it was sent: the same stroke again, not a second try */
    fresh = false; z = store.get('tbStroke', null);
    if (z && z.s === T.key && z.r === EDURoomUI.code() && Date.now() - z.t < 600000 && R.check(JSON.parse(T.key), [z.a])) setTimeout(function () {
      if (!T || T.key !== z.s || !humanTurn()) return; moveStriker(z.a[0]); aim = { angle: z.a[1], power: z.a[2] }; tbStrike();
    }, 350);
    store.remove('tbStroke');
  }
  /* the person on this phone lets go */
  function tbStrike() {
    var was = T.key, a = [R.r2(strikerX()), R.r2(aim.angle), R.r3(aim.power)], j = book([a]); if (!j) { renderAll(); return; }
    T.aim = { angle: a[1], power: a[2] }; fresh = false; if (guest()) store.set('tbStroke', { r: EDURoomUI.code(), t: Date.now(), s: was, a: a });
    j.own = true; T.q.push(j); if (API.onTurn) API.onTurn([a], API.state()); pump();
  }
  function tbCpu(pick) {
    var x = P.fitStriker(M.board.pieces, side(), R.r2(pick.x)), a = [x === null ? 0 : x, R.r2(pick.ang), R.r3(pick.power)], j; phase = 'aim'; j = book([a]); if (!j) return;
    T.q.push(j); if (API.onTurn) API.onTurn([a], API.state()); pump();
  }
  document.addEventListener('visibilitychange', function () { if (T && document.hidden && (T.now || T.q.length)) tbJump(); });

  /* before the start the host chooses how long the match is and, with 3 or 4 people, who plays with whom */
  var tbBox = null, tbTwo = null, tbTimer = 0;
  function tbChoice() { var m = store.get('tbMatch', SET.match), p = store.get('tbPair', 0); return { m: R.MATCH.hasOwnProperty(m) ? m : 'short', q: store.get('tbQueen', SET.queenFirst) !== false ? 1 : 0, p: p === 1 || p === 2 ? p : 0 }; }
  function tbNames() { return EDU.$$('#tb-seats li b').map(function (b) { return b.textContent; }); }
  /* the two parties for choice p, from the list of names: [[..], [..]] */
  function tbParties(l, p) { var a = l.length === 3 ? [p] : [0, [2, 1, 3][p]]; return [a.map(function (i) { return l[i]; }), l.filter(function (x, i) { return a.indexOf(i) < 0; })]; }
  function tbPairs(changed) {
    var l = tbNames(), n = l.length, c = tbChoice(), sel = tbBox && $('#tb-pair', tbBox), was = JSON.stringify(tbTwo); if (!sel || !tbBox.isConnected) return;
    tbTwo = n > 2 ? tbParties(l, c.p).map(function (x) { return x.join(' + '); }) : null; $('#tb-pair-f', tbBox).hidden = n < 3;
    var txt = n < 3 ? [] : [0, 1, 2].map(function (i) { var z = tbParties(l, i); return EDU.t('vs', { a: z[0].join(' + '), b: z[1].join(' + ') }); });
    if (sel.getAttribute('data-t') !== txt.join('|')) { sel.setAttribute('data-t', txt.join('|')); sel.replaceChildren.apply(sel, txt.map(function (x, i) { return EDU.el('option', { value: i, text: x }); })); }
    if (n > 2) sel.value = c.p;
    if (JSON.stringify(tbTwo) !== was) changed();
  }
  var tbChanged = null;

  var API = window.EDU_TABLE_GAME = {
    min: 2, max: 4, rnd: null, onTurn: null,
    pick: function (changed) {
      var c = tbChoice(), el = EDU.el; tbChanged = changed;
      function on(k, f) { return function () { store.set(k, f(this)); changed(); }; }
      tbBox = el('div', { class: 'cr-tb', id: 'tb-carrom' },
        el('div', { class: 'field', id: 'tb-pair-f', hidden: true }, el('label', { for: 'tb-pair', i18n: 'pair_label' }), el('select', { id: 'tb-pair', class: 'no-i18n', dir: 'auto', onchange: on('tbPair', function (e) { return +e.value; }) })),
        el('div', { class: 'field' }, el('label', { for: 'tb-match', i18n: 'match_len' }), el('select', { id: 'tb-match', onchange: on('tbMatch', function (e) { return e.value; }) },
          ['short', 'icf', 'club'].map(function (m) { return el('option', { value: m, selected: m === c.m, i18n: 'm_' + m }); }))),
        el('label', { class: 'check', for: 'tb-queen' }, el('input', { type: 'checkbox', id: 'tb-queen', checked: !!c.q, onchange: on('tbQueen', function (e) { return e.checked; }) }), ' ', el('span', { i18n: 'queen_first' })));
      return tbBox;
    },
    choice: function () {      /* asked for whenever the waiting room is drawn; the names are read a moment later, when the list stands */
      var c = tbChoice(); clearTimeout(tbTimer); tbTimer = setTimeout(function () { if (tbChanged && !T) tbPairs(tbChanged); }, 0);
      if (tbTwo) { c.a = tbTwo[0]; c.b = tbTwo[1]; } return c;
    },
    told: function (c) { return typeof c.a === 'string' && typeof c.b === 'string' ? EDU.t('vs', { a: c.a.slice(0, 60), b: c.b.slice(0, 60) }) : ''; },
    start: function (seats) {
      var c = tbChoice(), n = seats.length, l = tbNames(), nm = seats.map(function (s) { return s.name; }), a = nm.indexOf(l[0]), b = nm.indexOf(l[n === 3 ? c.p : [2, 1, 3][c.p]]), mate;
      if (n === 3) mate = b < 0 ? 0 : b; else if (n === 4) mate = a < 0 || b < 0 || a === b ? 2 : a === 0 ? b : b === 0 ? a : 6 - a - b;
      if (!T) tbEnter(); M = R.newMatch('pvp', { match: c.m, queenFirst: !!c.q, n: n, seat: R.seating(n, mate) });
      T.kinds = seats.map(function (s) { return s.kind; }); T.me = -1; tbSeat(); T.turn = ''; T.key = JSON.stringify(R.pack(M)); tbJump();
    },
    load: function (s, kinds) {
      var N = R.unpack(s), old, key, hit = false; if (!N || !Array.isArray(kinds) || kinds.length !== N.n) return false;
      if (!T) tbEnter(); key = JSON.stringify(R.pack(N)); old = T.key && JSON.parse(T.key); T.kinds = kinds.slice(); T.key = key;
      if (old && JSON.stringify(old) === key) { API.kinds(kinds); return true; }      /* nothing new: what is moving goes on */
      if (old && N.k > 0 && old.k === N.k) {      /* the same stroke, the host's phone has the coins a little elsewhere */
        [T.now].concat(T.q).forEach(function (j) { if (j && j.k === N.k) { j.to = key; hit = true; } });
        tbSeat(); if (hit) return true;
        if (N.boardNo !== M.boardNo || M.board.over) { tbJump(); return true; }
        stopCpu(); drag = null; T.now = { to: key, k: N.k }; phase = 'moving'; syncControls(); tbGlide(T.now, N); return true;
      }
      if (old) { fresh = false; store.remove('tbStroke'); } else M = N;
      tbSeat(); tbJump(); return true;
    },
    state: function () { return T ? JSON.parse(T.key) : null; },
    turn: function (s) { var i = s && !s.e && Array.isArray(s.s) ? s.s[s.t] : -1; return typeof i === 'number' ? i : -1; },
    check: function (s, acts) { return R.check(s, acts); },
    kinds: function (kinds) {
      if (!T) return; T.kinds = kinds.slice(); tbSeat(); if (T.now || T.q.length) { renderScore(); return; }
      if (phase === 'cpu') { if (kinds[M.seat[M.board.turn]] === 'cpu') return; stopCpu(); } begin();
    },
    play: function (acts, done) {
      var j = T && book(acts); if (!j) { done(false); return; } T.q.push(j); fresh = false; store.remove('tbStroke');
      if (guest()) j.done = done; else done(true);      /* the host's page passes the stroke on at once: everybody sees it at about the same time */
      pump();
    },
    leave: function () {
      if (!T) return; store.remove('tbStroke'); tw++; clearTimeout(T.wait); stopCpu(); W = null; drag = null; T = null; tbTwo = null; M = own; own = null; phase = 'aim'; trails = null; effects = []; lastEvents = null; aim = { angle: 0, power: 0.6 };
      renderAll(); restoreMsg(); maybeCpu();
    }
  };
  if (window.EDULive) EDULive.table({ slug: SLUG, game: API, play: PLAY, button: $('#tbDoor'), before: $('.cr-wrap') });

  /* ------------------------------------------------------------------ test hook (used by tools/tests/carrom.test.js)
     Sets up positions and plays shots instantly; it does not change normal play. */
  window.__gameTest = {
    /* coins: [{k:'w'|'b'|'q', x, y}] are on the board; every other coin counts as already pocketed */
    setup: function (o) {
      o = o || {};
      stopCpu(); W = null; phase = 'aim';
      var b = M.board, used = {};
      b.breakDone = o.breakDone !== false;
      if (o.turn >= 0 && o.turn < M.seat.length) b.turn = o.turn;
      b.pieces.forEach(function (p) { if (p.k !== 's') { p.on = false; p.vx = 0; p.vy = 0; } });
      (o.coins || []).forEach(function (c) {
        var p = b.pieces.filter(function (q) { return q.k === c.k && !used[q.id]; })[0];
        if (!p) return; used[p.id] = 1; p.on = true; p.x = c.x; p.y = c.y;
      });
      if (o.queen) b.queen = { st: o.queen.st, by: o.queen.by || null };
      b.due = { w: 0, b: 0 };
      R.placeStriker(M, o.strikerX || 0);
      renderAll();
      return this.state();
    },
    /* a spot on the straight line from the striker to a pocket (0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right) */
    lineToPocket: function (pocket, dist) {
      var s = striker(), pk = P.POCKETS[pocket];
      var ux = pk[0] - s.x, uy = pk[1] - s.y, L = Math.sqrt(ux * ux + uy * uy);
      return { x: s.x + ux / L * dist, y: s.y + uy / L * dist, angle: P.angleOf(side(), ux, uy) };
    },
    angleTo: function (x, y) { var s = striker(); return P.angleOf(side(), x - s.x, y - s.y); },
    /* fire with this angle and power (0..1) and fast-forward the physics to rest */
    shoot: function (angle, power) {
      stopCpu();
      if (phase !== 'aim' || M.board.over) return null;
      aim.angle = angle; aim.power = power;
      startShot(angle, power);
      while (stepOnce()) { /* fast-forward */ }
      settle();
      return this.state();
    },
    state: function () {
      var b = M.board;
      return { turn: b.turn, colors: b.colors.slice(), scores: M.scores.slice(), queen: { st: b.queen.st, by: b.queen.by }, shots: b.shots,
        onBoard: { w: R.onBoard(b, 'w'), b: R.onBoard(b, 'b'), q: R.onBoard(b, 'q') }, boardOver: b.over, matchOver: M.over, boardNo: M.boardNo,
        last: b.last ? { msgs: b.last.msgs.map(function (m) { return m[0]; }), again: b.last.again, foul: b.last.foul, pocketed: b.last.pocketed.slice() } : null,
        striker: { x: striker().x, y: striker().y }, phase: phase, mode: M.mode, n: M.n, view: VQ };
    },
    coins: function () { return R.pack(M).p; },      /* where every piece lies on the screen */
    fast: function (on) { fast = !!on; if (T && fast) tbJump(); },      /* several phones: no pictures in between */
    /* one stroke through the controls of the page: place on the base line, angle and power as the rules see them */
    stroke: function (x, angle, power) { if (!humanTurn()) return false; moveStriker(x); aim.angle = R.r2(angle); aim.power = R.r3(power); strike(); return true; },
    setRandom: function (fn) { rnd = typeof fn === 'function' ? fn : Math.random; },
    physics: P, rules: R
  };
})();
