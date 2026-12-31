/* Only for the Bonafide Certificate Maker: the day and the year of a date in words. Joined to core.js by tools/number_words.js. */
  /* English ordinals for the day of a date: First .. Thirty-First */
  var EN_ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth',
    'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth'];
  function day(d, lang) {
    d = Math.floor(Number(d) || 0);
    if (d < 1 || d > 31) return '';
    if (lang === 'en' || !N[lang]) {
      if (d <= 20) return EN_ORD[d];
      if (d === 30) return 'Thirtieth';
      return EN10[Math.floor(d / 10)] + '-' + EN_ORD[d % 10];
    }
    return N[lang][d];
  }
  /* Years 1100-1999 are said as "nineteen hundred ..." in English and in the languages where that is the everyday
     way of saying a year in a date of birth; the Dravidian languages say the full number. */
  var CENT = { hi: ' सौ', ur: ' سو', pa: ' ਸੌ', mr: 'शे', gu: 'સો', bn: 'শো', or: ' ଶହ' };
  function year(y, lang) {
    y = Math.floor(Number(y) || 0);
    if (y <= 0) return '';
    if (!N[lang] && lang !== 'en') lang = 'en';
    if (y >= 1100 && y <= 1999) {
      var c = Math.floor(y / 100), r = y % 100;
      if (lang === 'en') return en99(c) + ' Hundred' + (r ? ' ' + en99(r).replace(' ', '-') : '');
      if (CENT[lang]) return N[lang][c] + CENT[lang] + (r ? ' ' + N[lang][r] : '');
    }
    var w = say(y, lang);
    return lang === 'en' ? w.replace(/(Twenty|Thirty|Forty|Fifty|Sixty|Seventy|Eighty|Ninety) (One|Two|Three|Four|Five|Six|Seven|Eight|Nine)$/, '$1-$2') : w;
  }
