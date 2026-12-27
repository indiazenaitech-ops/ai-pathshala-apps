/* Raja Mantri Chor Sipahi: the ten friendly figures on the slips, drawn here as SVG (window.RajaFigures.draw(role) gives the markup).
   All of them share one face; hat, hair, beard, clothes and the thing in the hand make the difference. Colours stay the same in light and dark: they are ink on paper. */
(function () {
  'use strict';
  const INK = '#33261d', line = 'stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  const p = (d, fill, more) => '<path d="' + d + '" fill="' + (fill || 'none') + '" ' + line + ' ' + (more || '') + '/>', c = (x, y, r, fill, more) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (more === undefined ? line : more) + '/>';
  const flat = (d, fill) => '<path d="' + d + '" fill="' + fill + '"/>', dot = (x, y, r, fill) => c(x, y, r, fill, '');
  /* clothes: the shoulders, with a neck opening */
  const body = (fill, more) => p('M14 128C15 104 32 95 46 92Q60 101 74 92C88 95 105 104 106 128Z', fill) + (more || '');
  const head = (skin, o) => {
    o = o || {}; const eyes = dot(49, 61, 3, INK) + dot(71, 61, 3, INK) + dot(50, 60, 1, '#fff') + dot(72, 60, 1, '#fff');
    return p('M52 82V93Q60 99 68 93V82Z', skin) + (o.ears === false ? '' : c(34, 63, 5.5, skin) + c(86, 63, 5.5, skin)) + p('M35 58C35 40 46 34 60 34S85 40 85 58C85 78 73 88 60 88S35 78 35 58Z', skin)
      + '<g opacity=".45">' + dot(43, 70, 4.2, '#e9736a') + dot(77, 70, 4.2, '#e9736a') + '</g>' + (o.over || '') + eyes + (o.brow === false ? '' : p('M43 53q6 -4 11 -1') + p('M66 52q6 -3 11 1')) + p('M60 63q-3 5 1 6') + (o.mouth || p('M52 76q8 6 16 0'));
  };
  const curl = (fill) => p('M60 72C54 69 46 70 42 74C38 77 34 74 36 70C32 73 34 81 41 80C49 80 55 78 60 75C65 78 71 80 79 80C86 81 88 73 84 70C86 74 82 77 78 74C74 70 66 69 60 72Z', fill);
  const S1 = '#d99a6c', S2 = '#c5835a', S3 = '#e3ab80', S4 = '#b97a50';
  const F = {
    /* Raja: crown and curled moustache */
    R: () => body('#a83274', p('M46 92Q60 118 74 92') + p('M22 108Q60 128 98 108') + c(60, 109, 5, '#ffc93c'))
      + head(S1, { mouth: curl('#3a2a22') + p('M55 82q5 3 10 0') }) + p('M35 47L30 16L45 28L60 8L75 28L90 16L85 47Q60 38 35 47Z', '#ffc93c') + dot(60, 28, 4, '#d6336c') + dot(45, 34, 2.6, '#2a9d8f') + dot(75, 34, 2.6, '#2a9d8f') + c(30, 15, 3, '#fff3c4') + c(60, 7, 3, '#fff3c4') + c(90, 15, 3, '#fff3c4'),
    /* Rani: long hair, small crown, earrings */
    Q: () => p('M31 60C24 30 44 24 60 24S96 30 89 60C94 82 96 96 90 106H30C24 96 26 82 31 60Z', '#3a2a22') + body('#e0568a', p('M44 93Q60 122 76 93') + c(60, 110, 4.4, '#ffc93c') + dot(50, 104, 2.4, '#ffc93c') + dot(70, 104, 2.4, '#ffc93c'))
      + head(S3, { ears: false, mouth: p('M52 75q8 8 16 0Z', '#c94f5c') }) + flat('M36 56C36 40 48 36 60 36C54 46 46 50 36 56ZM84 56C84 40 72 36 60 36C66 46 74 50 84 56Z', '#3a2a22') + p('M38 38L42 22L52 31L60 16L68 31L78 22L82 38Q60 28 38 38Z', '#ffc93c') + dot(60, 28, 3, '#7b5cd6') + c(33, 76, 3.6, '#ffc93c') + c(87, 76, 3.6, '#ffc93c'),
    /* Mantri: turban with a feather, white beard, scroll */
    M: () => body('#2f7d6b', p('M60 97V128') + dot(66, 108, 2, '#ffe6a7') + dot(66, 118, 2, '#ffe6a7')) + head(S2, { mouth: p('M37 66C38 94 50 104 60 106C70 104 82 94 83 66C78 74 70 72 60 73C50 72 42 74 37 66Z', '#f3efe6') + p('M54 81q6 4 12 0') })
      + p('M60 28C56 16 62 2 72 -1C73 12 69 22 60 28Z', '#7cc4b4') + p('M31 50C26 26 44 14 60 14S94 26 89 50Q60 38 31 50Z', '#e8743b') + p('M34 42Q58 20 86 32') + p('M33 49Q62 28 88 42') + c(60, 33, 4.6, '#ffc93c') + p('M80 116L102 99L110 109L88 126Z', '#fff3d6') + p('M88 114l12 -9M92 119l11 -8'),
    /* Senapati: helmet with a plume, round shield */
    G: () => p('M58 14C36 -4 84 -4 62 14Z', '#d6336c') + body('#7a8aa0', p('M24 110Q60 126 96 110') + p('M44 96L52 116M76 96L68 116')) + head(S4, { mouth: p('M44 74Q52 69 60 72Q68 69 76 74Q68 79 60 76Q52 79 44 74Z', '#3a2a22') + p('M55 82q5 3 10 0') })
      + p('M31 58C28 28 44 14 60 14S92 28 89 58L80 50Q60 42 40 50Z', '#b9c4d3') + p('M60 14V45') + c(60, 40, 4, '#ffc93c') + c(98, 110, 16, '#ffc93c') + c(98, 110, 9, '#e8743b') + dot(98, 110, 3, '#fff3c4'),
    /* Vidushak: cap with bells, a big laugh */
    V: () => body('#4f8fd9', p('M46 92L60 128L74 92Z', '#ffc93c') + dot(60, 106, 2.6, INK) + dot(60, 116, 2.6, INK)) + head(S3, { brow: false, mouth: p('M46 73Q60 93 74 73Q60 78 46 73Z', '#fff') + dot(60, 67, 5, '#e2504a') }) + p('M43 51q5 -7 10 0M67 51q5 -7 10 0')
      + p('M35 46C28 36 20 36 12 46C12 28 28 16 42 22C48 12 56 10 60 10V41Q46 38 35 46Z', '#e2504a') + p('M85 46C92 36 100 36 108 46C108 28 92 16 78 22C72 12 64 10 60 10V41Q74 38 85 46Z', '#3aa978') + c(12, 48, 4.4, '#ffc93c') + c(108, 48, 4.4, '#ffc93c') + c(60, 9, 4.4, '#ffc93c'),
    /* Praja: straw hat, an ear of wheat */
    P: () => body('#f2ead8', p('M60 98V128') + p('M30 100C40 112 44 120 44 128M90 100C80 112 76 120 76 128')) + head(S2, { mouth: p('M50 75Q60 86 70 75Q60 79 50 75Z', '#fff') }) + flat('M36 54C38 40 48 36 60 36S82 40 84 54Q60 42 36 54Z', '#3a2a22')
      + p('M14 46Q36 34 42 20Q60 8 78 20Q84 34 106 46Q60 34 14 46Z', '#f0c45a') + p('M40 30Q60 22 80 30') + p('M99 128Q101 108 98 92') + p('M98 92q-6 -4 -4 -10q7 2 4 10ZM99 101q7 -3 8 -9q-7 0 -8 9ZM99 104q-8 -2 -9 -8q8 -1 9 8ZM100 113q7 -3 8 -9q-7 0 -8 9Z', '#f0c45a'),
    /* Sipahi, Police: cap with a star */
    S: () => body('#b08d57', p('M60 97V128') + p('M26 104l16 -6M94 104l-16 -6') + p('M72 108h14v10q-7 5 -14 0Z', '#c9a874') + c(44, 112, 5, '#ffc93c')) + head(S1, { mouth: p('M45 74Q52 68 60 72Q68 68 75 74Q68 78 60 76Q52 78 45 74Z', '#3a2a22') + p('M54 81q6 4 12 0') })
      + p('M33 46C30 26 44 16 60 16S90 26 87 46Q60 36 33 46Z', '#8a6a3a') + p('M31 50Q60 34 89 50Q74 56 60 52Q46 56 31 50Z', '#5d4524') + p('M60 21l3 6 6.600 1 -4.800 4.600 1.200 6.600 -6 -3.200 -6 3.200 1.200 -6.600 -4.800 -4.600 6.600 -1Z', '#ffc93c'),
    /* Chor: eye mask, woollen cap, a sack of laddoos */
    C: () => c(99, 104, 16, '#c79a5b') + p('M91 90q8 -8 16 0l-3 4h-10Z', '#c79a5b') + c(94, 84, 5, '#ffb545') + c(104, 84, 5, '#ffb545') + c(99, 77, 5, '#ffb545') + body('#f4f1ea', flat('M19 112Q60 121 101 112L104 120Q60 129 16 120Z', '#3b4660') + flat('M31 99Q60 111 89 99L96 104Q60 117 24 104Z', '#3b4660'))
      + head(S2, { brow: false, over: p('M34 56Q46 50 60 56Q74 50 86 56L85 66Q72 70 60 64Q48 70 35 66Z', '#3b4660') + c(49, 61, 6, '#fff') + c(71, 61, 6, '#fff'), mouth: p('M48 75Q62 87 74 72Q62 78 48 75Z', '#fff') }) + p('M34 48C32 26 46 18 60 18S88 26 86 48Q60 38 34 48Z', '#5b6a8c') + p('M33 49Q60 36 87 49L86 55Q60 43 34 55Z', '#7f8fb3') + c(60, 16, 4.6, '#7f8fb3'),
    /* Babu: round glasses, shawl, umbrella */
    B: () => body('#fbf6ea', p('M60 98V122') + dot(65, 108, 2, INK) + dot(65, 116, 2, INK) + p('M14 128C15 108 26 99 36 96L48 128Z', '#c8553d')) + head(S3, { mouth: p('M49 74Q60 67 71 74Q60 76 49 74Z', '#3a2a22') + p('M53 80q7 5 14 0'), over: c(49, 61, 8.5, '#eaf6ff') + c(71, 61, 8.5, '#eaf6ff') + p('M57.500 60h5') })
      + p('M34 54C30 32 44 24 62 25C80 25 90 36 86 54C82 44 74 41 64 41C54 42 42 42 34 54Z', '#3a2a22') + p('M98 126V98') + p('M82 102Q98 76 114 102Q110 97 106 102Q102 97 98 102Q94 97 90 102Q86 97 82 102Z', '#33405c') + p('M98 86v-5'),
    /* Dakat: head cloth and a moustache as wide as the slip */
    D: () => body('#7b4a2e', p('M46 92L60 110L74 92') + p('M28 102Q60 124 92 102', 'none', 'stroke-dasharray="6 5"')) + head(S4, { mouth: p('M60 72C52 66 40 68 32 63C24 59 20 65 24 70C32 83 50 83 60 78C70 83 88 83 96 70C100 65 96 59 88 63C80 68 68 66 60 72Z', '#2b201a') + p('M52 83q8 4 16 0') })
      + p('M86 44Q100 40 106 50Q98 50 96 58Q90 54 86 50Z', '#d6453d') + p('M33 50C28 28 44 16 60 16S92 28 87 50Q60 36 33 50Z', '#d6453d') + dot(48, 30, 2.8, '#fff3d6') + dot(60, 24, 2.8, '#fff3d6') + dot(72, 30, 2.8, '#fff3d6') + dot(60, 34, 2.8, '#fff3d6')
  };
  window.RajaFigures = { draw: (role) => (F[role] ? '<svg class="fig" viewBox="0 -4 120 132" aria-hidden="true" focusable="false">' + F[role]() + '</svg>' : ''), all: Object.keys(F) };
})();
