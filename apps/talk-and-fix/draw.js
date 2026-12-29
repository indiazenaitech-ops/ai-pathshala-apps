/* Talk & Fix: all pictures, as SVG text. The same picture stands on the machine and in the book; no words here (names for screen readers come from app.js). */
(function () {
  'use strict';
  const svg = (inner, cls, box) => `<svg class="${cls || 'ic'}" viewBox="${box || '0 0 48 48'}" aria-hidden="true" focusable="false">${inner}</svg>`;
  const at = (r, deg, c) => { const a = deg * Math.PI / 180, o = c || 24; return [(o + r * Math.cos(a)).toFixed(1), (o + r * Math.sin(a)).toFixed(1)]; };
  const rays = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `M${at(14, i * 45)}L${at(21, i * 45)}`).join('');
  const star = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => at(i % 2 ? 9 : 21, i * 36 - 90, 24).join(',')).join(' ');
  const curl = Array.from({ length: 46 }, (_, i) => (i ? 'L' : 'M') + at(1 + i * .42, i * 22)).join('');
  const SIGN = [
    `<circle cx="24" cy="24" r="8.5"/><path d="${rays}"/>`,                                                                                                   /* sun */
    [0, 72, 144, 216, 288].map((d) => { const p = at(9.5, d - 90, 19); return `<circle cx="${Number(p[0]) + 5}" cy="${p[1]}" r="6.2"/>`; }).join('') + '<circle class="s" cx="24" cy="19" r="3"/><path d="M24 34V45M24 42C28 42 31 40 33 37"/>',      /* flower */
    `<polygon points="${star}"/>`,                                                                                                                                 /* star */
    '<path d="M5 24C11 12 27 11 35 24C27 37 11 36 5 24ZM35 24L44 15V33Z"/><circle class="s" cx="14" cy="21" r="1.6"/>',                                         /* fish */
    '<path d="M9 39C3 20 18 7 41 7C43 28 29 44 9 39ZM5 44L29 19M20 28V19M20 28H30"/>',                                                                           /* leaf */
    '<path d="M24 5C24 5 10 21 10 30A14 14 0 0 0 38 30C38 21 24 5 24 5Z"/><path d="M17 31A7 7 0 0 0 23 37"/>',                                                  /* drop */
    '<path d="M30 6A19 19 0 1 0 42 32A16 16 0 0 1 30 6Z"/>',                                                                                                     /* moon */
    '<path d="M27 3L41 17L22 33L11 14ZM27 3L22 33M11 14L41 17M22 33C16 36 24 40 17 45"/>',                                                                       /* kite */
    '<path d="M4 25A20 20 0 0 1 44 25C40 21 35 21 31 25C27 21 21 21 17 25C13 21 8 21 4 25ZM24 25V39A5 5 0 0 1 14 39"/>',                                         /* umbrella */
    '<path d="M24 45V24M24 34L32 28M15 31A9 9 0 0 1 10 15A14 13 0 0 1 37 12A10 10 0 0 1 34 31Z"/>',                                                               /* tree */
    `<path d="${curl}"/>`,                                                                                                                                         /* spiral */
    '<path d="M4 13C10 5 14 5 20 13S30 21 36 13L44 9M4 26C10 18 14 18 20 26S30 34 36 26L44 22M4 39C10 31 14 31 20 39S30 47 36 39L44 35"/>'                      /* waves */
  ];
  const SHAPE = ['<circle cx="24" cy="24" r="20"/>', '<rect x="5" y="5" width="38" height="38"/>', '<path d="M24 4L45 43H3Z"/>', '<path d="M24 2L46 24L24 46L2 24Z"/>'];
  const mark = (m, y) => ['<circle class="s" cx="24" cy="' + y + '" r="4.5"/>', `<path d="M18 ${y - 6}L30 ${y + 6}M30 ${y - 6}L18 ${y + 6}"/>`, `<path d="M15 ${y}H33"/>`, `<circle cx="24" cy="${y}" r="7"/>`][m];
  const KIND = [
    '<path d="M4 11C16 3 30 19 44 11M4 24H17M31 24H44M4 37C16 29 30 45 44 37"/><path d="M20 19L28 29"/>',
    '<rect x="6" y="7" width="13" height="34" rx="6"/><circle class="s" cx="12.500" cy="14" r="3"/><rect x="29" y="7" width="13" height="34" rx="6"/><circle class="s" cx="35.500" cy="34" r="3"/>',
    '<circle cx="24" cy="26" r="14"/><path d="M24 26V12M24 4V6M7 11L9 13M41 11L39 13"/>',
    '<rect x="5" y="5" width="17" height="17" rx="4"/><rect x="26" y="5" width="17" height="17" rx="4"/><rect x="5" y="26" width="17" height="17" rx="4"/><rect class="s" x="26" y="26" width="17" height="17" rx="4"/>',
    '<circle cx="12" cy="24" r="8"/><path d="M27 17H41V31H27Z"/><circle class="s" cx="12" cy="24" r="2"/><path d="M31 21L37 27M37 21L31 27M4 41H44"/>',
    '<path d="M4 36A20 20 0 0 1 44 36ZM24 36L33 22"/><circle class="s" cx="24" cy="36" r="2.500"/>',
    '<path d="M4 9H18V32A7 7 0 0 0 25 39H44M4 20H7V28A22 22 0 0 0 25 28H44M18 9V20" /><path d="M36 24V43"/>',
    '<path d="M10 34C15 29 13 10 24 10S33 29 38 34ZM24 10V5"/><path d="M19 40A5 5 0 0 0 29 40"/>'
  ];
  window.DRAW = {
    kind: (k) => svg(KIND[k]), sign: (i) => svg(SIGN[i]),
    shape: (s) => svg(SHAPE[s]), mark: (m) => svg(mark(m, 24)), fig: (s, m) => svg(SHAPE[s] + mark(m, s === 2 ? 31 : 24)),
    color: (c) => `<svg class="sw" aria-hidden="true" focusable="false"><rect width="100%" height="100%" fill="url(#p${c})"/></svg>`,
    wire: (c, i) => { const d = ['M-6 24C70 2 120 46 200 24S300 10 330 24', 'M-6 24C60 42 140 4 210 26S300 34 330 24', 'M-6 24C50 10 110 40 170 22S280 38 330 24'][i % 3]; return `<svg viewBox="0 0 324 48" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="edge" d="${d}"/><path class="core" stroke="url(#p${c})" d="${d}"/></svg>`; },
    lever: (up) => svg(`<rect class="bx" x="3" y="3" width="34" height="60" rx="12"/><circle class="kn" cx="20" cy="${up ? 18 : 48}" r="10"/>`, 'lv ' + (up ? 'up' : 'down'), '0 0 40 66'),
    arrow: (d) => svg(`<path stroke-width="5" transform="rotate(${d * 45} 24 24)" d="M24 43V6M11 19L24 6L37 19"/>`),
    pipe: (n) => svg(`<rect x="2" y="8" width="96" height="22" rx="3"/>` + Array.from({ length: n }, (_, i) => `<rect class="s" x="${50 - n * 8 + i * 16 + 5}" y="4" width="6" height="30" rx="2" stroke-width="1"/>`).join(''), 'ic', '0 0 100 38'),
    bulb: (on) => svg(on ? `<circle class="s" cx="24" cy="24" r="12"/><path d="${rays}"/>` : '<circle cx="24" cy="24" r="12" stroke-dasharray="4 5"/>'),
    /* bells of three sizes; one, two or three stripes say the same again */
    bell: (b, scale) => { const s = [22, 31, 41][b] * (scale || 1); return `<svg class="ic bl" style="width:${s}px;height:${s}px" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M6 37C13 31 10 8 24 8S35 31 42 37ZM24 8V3M19 43A5 4 0 0 0 29 43"/>${[[25], [21, 29], [18, 25, 32]][b].map((y) => `<path stroke-width="3" d="M${y < 20 ? 17 : 15} ${y}H${y < 20 ? 31 : 33}"/>`).join('')}</svg>`; },
    /* the whole machine: p from 0 to 1 = how much of it works again */
    scene: (theme, p, fin) => {
      const n = (v) => v.toFixed(1), full = p >= 1, S = [
        () => `<path class="l" d="M10 104H310"/><path class="b" d="M92 104V44H118V104Z"/><path class="b" d="M97 44V30H113V44Z"/><path class="l" d="M105 32L60 18L44 34"/><path class="b" d="M118 50H156V62H150V58H118Z"/><path class="b" d="M136 78H172L167 104H141Z"/><path class="water" d="M${n(141 - 4.2 * p)} ${n(102 - 21 * p)}H${n(167 + 4.2 * p)}L166 102H142Z"/>${full ? '<g class="move" style="--to:translateY(3px)"><path class="water" d="M151 62H155V84H151Z"/></g>' : ''}<g class="${p > .3 ? '' : 'off'}"><path class="l" d="M214 104V74M214 84C204 84 202 76 202 70C210 70 214 76 214 84M214 78C224 78 226 70 226 64C218 64 214 70 214 78"/></g><g class="${p > .6 ? '' : 'off'}"><path class="l" d="M250 104V62M250 76C238 76 236 66 236 58C246 58 250 66 250 76M250 70C262 70 264 60 264 52C254 52 250 60 250 70"/></g><g class="${full ? '' : 'off'}"><circle class="mango" cx="290" cy="58" r="11"/><path class="l" d="M290 104V69M290 88C280 88 278 80 278 76M290 92C300 92 302 84 302 80"/></g>`,
        () => `<path class="l" d="M10 106H310"/><path class="b" d="M70 18H140L118 50H92Z"/><path class="mango" d="M${n(84 + 16 * p * .3)} 18C84 6 100 6 102 18ZM106 18C106 4 124 6 126 18Z" ${full ? 'opacity=".25"' : ''}/><path class="b" d="M78 50H132V106H78Z"/><circle class="l" cx="105" cy="78" r="15"/><g class="move" style="--to:rotate(120deg);transform-origin:105px 78px"><path class="l" d="M105 67V89M94 78H116"/></g><path class="b" d="M132 70H160V80H152V76H132Z"/><path class="l" d="M142 84L146 106H168L172 84"/><path class="mango" d="M${n(146.500 - 3.4 * p)} ${n(104 - 17 * p)}H${n(167.500 + 3.4 * p)}L166.500 104H147.500Z"/>${[210, 245, 280].map((x, i) => `<g class="${p > (i + .5) / 3 ? '' : 'off'}"><path class="l" d="M${x - 11} 74L${x - 7} 106H${x + 7}L${x + 11} 74Z"/><path class="mango" d="M${x - 9} 84H${x + 9}L${x + 6} 104H${x - 6}Z"/><path class="l" d="M${x + 2} 84L${x + 7} 60"/></g>`).join('')}`,
        () => `<path class="l" d="M10 108H310M120 108V58M120 66H138M120 88H138"/><g class="${full ? 'move' : ''}" style="--to:translateY(-16px)">${full ? '<path class="fire" d="M150 96C146 108 156 112 160 118C164 112 174 108 170 96Z"/>' : ''}<path class="b" d="M144 94V46C144 28 152 16 160 10C168 16 176 28 176 46V94Z"/><path class="b" d="M144 70L130 96H144ZM176 70L190 96H176Z"/>${[40, 58, 76].map((y, i) => `<circle class="${p > (2.5 - i) / 3 ? 'fire' : 'b'}" cx="160" cy="${y}" r="6.500"/><circle class="l" cx="160" cy="${y}" r="6.500"/>`).join('')}</g>${[[40, 30], [80, 58], [226, 26], [262, 62], [294, 30], [58, 82]].map(([x, y], i) => `<path class="l ${p > i / 6 ? '' : 'off'}" d="M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}"/>`).join('')}`,
        () => `<path class="l" d="M10 104H310"/>${Array.from({ length: 12 }, (_, i) => `<path class="l ${p >= (i + 1) / 12 ? '' : 'off'}" d="M${24 + i * 25} 104V111"/>`).join('')}<path class="b" d="M236 16H262V66H236Z"/><path class="l" d="M249 66V104"/><circle class="${full ? 'b' : 'stop'}" cx="249" cy="30" r="8"/><circle class="${full ? 'go' : 'b'}" cx="249" cy="52" r="8"/><g class="${full ? 'move' : ''}" style="--to:translateX(26px)"><path class="b" d="M34 50H112V94H34ZM118 50H172C190 52 200 72 200 94H118Z"/><path class="l" d="M46 60H62V74H46ZM74 60H90V74H74ZM130 60H146V74H130ZM160 60H172C178 62 182 68 183 74H160Z"/><circle class="b" cx="54" cy="97" r="7"/><circle class="b" cx="94" cy="97" r="7"/><circle class="b" cx="138" cy="97" r="7"/><circle class="b" cx="178" cy="97" r="7"/></g>`
      ];
      return svg(S[theme](), 'scene' + (fin ? ' fin' : ''), '0 0 320 120');
    }
  };
})();
