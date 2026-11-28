/* Land Area Converter: ALL unit values live in this one file.
   Every factor is "square feet in ONE unit".

   Rules we follow
   - Exact, legal definitions for standard units (acre, hectare, are, sq metre, sq yard, cent/decimal, guntha).
   - For traditional units we use only the value most widely used in that state's revenue work, with a note.
     If we were not reasonably sure of a value for a state, the unit is LEFT OUT for that state (the user can
     still type their own village value, which is saved on the device).
   - `varies: true` puts a "varies by area" badge on the row: the value is common, but districts differ.

   Shape of a state:
     id       key used for strings (st_<id>) and storage
     main     the traditional "main" unit whose value can come from a variant or from the user's own value
     variants [{ id, f }]  choices for the main unit (labels: v_<id>); first one is the default
     units    traditional rows: { id, main:true } | { id, f } (fixed) | { id, of:[parentId, n] } (= 1/n of parent)
     chain    units used to write an area "in local words", biggest first (e.g. 2 bigha 5 biswa)
     pri      standard units also used in that state (shown in the state group, in this order)
     custom   unit the "In my village 1 ___ = … sq ft" box sets (defaults to main, else 'bigha')
     def      unit shown first when the app opens for this state
*/
window.LAND_DATA = (function () {
  'use strict';
  var SQM = 0.09290304;               // 1 sq ft = 0.09290304 m² exactly (1 ft = 0.3048 m)
  var M2 = 1 / SQM;                   // sq ft in 1 m² = 10.7639104…

  /* Standard units (same everywhere in India) */
  var STD = [
    { id: 'sqft', f: 1 },
    { id: 'sqyd', f: 9 },                 // 1 sq yard (gaj / vaar / gajam) = 3 ft × 3 ft
    { id: 'sqm', f: M2 },
    { id: 'are', f: 100 * M2 },           // 1 are = 100 m² (Kerala, Maharashtra 7/12 "H-R", Tamil Nadu patta)
    { id: 'hectare', f: 10000 * M2 },     // 1 hectare = 100 are = 10,000 m²
    { id: 'acre', f: 43560 },             // 1 acre = 43,560 sq ft = 4,046.8564224 m²
    { id: 'sqkm', f: 1e6 * M2 },
    { id: 'cent', f: 435.6 },             // 1 cent = 1/100 acre (Kerala, Tamil Nadu, Andhra, Karnataka coast)
    { id: 'decimal', f: 435.6 },          // 1 decimal / dismil / shatak = 1/100 acre (Bihar, Jharkhand, Bengal, Odisha, Assam)
    { id: 'guntha', f: 1089 },            // 1 guntha / gunta = 1/40 acre = 121 sq yd (Maharashtra, Gujarat, Karnataka, Telangana)
    { id: 'ground', f: 2400 }             // 1 ground = 2,400 sq ft (Chennai and Tamil Nadu house plots)
  ];

  var STATES = [
    { id: 'up', main: 'bigha',
      /* Pucca bigha 3,025 sq yd (165 ft × 165 ft) = 27,225 sq ft, west and central UP.
         Kachha bigha: one third of a pucca bigha in many villages; it differs a lot, so it carries the badge. */
      variants: [{ id: 'pucca', f: 27225 }, { id: 'kachha', f: 9075, varies: true }],
      units: [{ id: 'bigha', main: true }, { id: 'biswa', of: ['bigha', 20] }, { id: 'biswansi', of: ['biswa', 20] }],
      chain: ['bigha', 'biswa', 'biswansi'], pri: ['acre', 'hectare', 'sqyd'], def: 'bigha' },

    { id: 'br', main: 'bigha',
      /* Bihar survey standard: 1 bigha = 20 katha, 1 katha = 20 dhur, 1 dhur = 20 dhurki.
         1 katha = 1,361.25 sq ft, 1 bigha = 27,225 sq ft = 62.5 decimal. Some districts use other values. */
      variants: [{ id: 'std', f: 27225 }],
      units: [{ id: 'bigha', main: true }, { id: 'katha', of: ['bigha', 20] }, { id: 'dhur', of: ['katha', 20] }, { id: 'dhurki', of: ['dhur', 20] }],
      chain: ['bigha', 'katha', 'dhur'], pri: ['decimal', 'acre', 'sqft'], def: 'bigha' },

    { id: 'jh', main: null,
      /* Jharkhand land records use acre and decimal (dismil). Local katha values differ (left for the user). */
      units: [], chain: [], pri: ['decimal', 'acre', 'sqft'], custom: 'katha', def: 'decimal' },

    { id: 'wb', main: 'bigha',
      /* West Bengal: 1 bigha = 20 katha = 14,400 sq ft (1,600 sq yd, about 33 decimal); 1 katha = 16 chatak = 720 sq ft;
         1 chatak = 45 sq ft. */
      variants: [{ id: 'std', f: 14400 }],
      units: [{ id: 'bigha', main: true }, { id: 'katha', of: ['bigha', 20] }, { id: 'chatak', of: ['katha', 16] }],
      chain: ['bigha', 'katha', 'chatak'], pri: ['decimal', 'acre', 'sqft'], def: 'katha' },

    { id: 'as', main: 'bigha',
      /* Assam: 1 bigha = 5 katha = 14,400 sq ft; 1 katha = 20 lessa (lecha) = 2,880 sq ft; 1 lessa = 144 sq ft. */
      variants: [{ id: 'std', f: 14400 }],
      units: [{ id: 'bigha', main: true }, { id: 'katha', of: ['bigha', 5] }, { id: 'lessa', of: ['katha', 20] }],
      chain: ['bigha', 'katha', 'lessa'], pri: ['acre', 'hectare', 'sqft'], def: 'bigha' },

    { id: 'or', main: null,
      /* Odisha records (RoR) use acre and decimal; 1 acre = 100 decimal. */
      units: [], chain: [], pri: ['decimal', 'acre', 'hectare', 'sqft'], def: 'decimal' },

    { id: 'rj', main: 'bigha',
      /* Rajasthan: pucca bigha 3,025 sq yd (165 ft × 165 ft) = 27,225 sq ft;
         kachha bigha 1,936 sq yd (132 ft × 132 ft) = 17,424 sq ft. Both are in common use; 1 bigha = 20 biswa. */
      variants: [{ id: 'pucca', f: 27225 }, { id: 'kachha', f: 17424 }],
      units: [{ id: 'bigha', main: true }, { id: 'biswa', of: ['bigha', 20] }, { id: 'biswansi', of: ['biswa', 20] }],
      chain: ['bigha', 'biswa', 'biswansi'], pri: ['hectare', 'acre', 'sqyd'], def: 'bigha' },

    { id: 'dl', main: 'bigha',
      /* Delhi revenue: 4.8 bigha = 1 acre, so 1 bigha = 9,075 sq ft (about 1,008 sq yd); 1 bigha = 20 biswa. */
      variants: [{ id: 'std', f: 9075 }],
      units: [{ id: 'bigha', main: true }, { id: 'biswa', of: ['bigha', 20] }, { id: 'biswansi', of: ['biswa', 20] }],
      chain: ['bigha', 'biswa', 'biswansi'], pri: ['sqyd', 'acre', 'sqft'], def: 'bigha' },

    { id: 'hr', main: null,
      /* Haryana revenue: 1 killa (acre) = 8 kanal, 1 kanal = 20 marla, 1 marla = 9 sarsai.
         1 kanal = 5,445 sq ft, 1 marla = 272.25 sq ft (30.25 sq yd). Bigha values differ: user's own value. */
      units: [{ id: 'killa', f: 43560 }, { id: 'kanal', of: ['killa', 8] }, { id: 'marla', of: ['kanal', 20] }, { id: 'sarsai', of: ['marla', 9] }],
      chain: ['killa', 'kanal', 'marla', 'sarsai'], pri: ['acre', 'sqyd', 'sqft'], custom: 'bigha', def: 'kanal' },

    { id: 'pb', main: null,
      /* Punjab & Chandigarh revenue: same killa–kanal–marla–sarsai system as Haryana. */
      units: [{ id: 'killa', f: 43560 }, { id: 'kanal', of: ['killa', 8] }, { id: 'marla', of: ['kanal', 20] }, { id: 'sarsai', of: ['marla', 9] }],
      chain: ['killa', 'kanal', 'marla', 'sarsai'], pri: ['acre', 'sqyd', 'sqft'], custom: 'bigha', def: 'kanal' },

    { id: 'hp', main: 'bigha',
      /* Himachal Pradesh: 1 bigha = 20 biswa ≈ 8,712 sq ft (1/5 acre, about 809 m²); 1 biswa ≈ 435.6 sq ft.
         Common in Kangra, Mandi, Shimla records, but some areas differ. */
      variants: [{ id: 'std', f: 8712, varies: true }],
      units: [{ id: 'bigha', main: true }, { id: 'biswa', of: ['bigha', 20] }, { id: 'biswansi', of: ['biswa', 20] }],
      chain: ['bigha', 'biswa', 'biswansi'], pri: ['hectare', 'sqm', 'sqft'], def: 'bigha' },

    { id: 'uk', main: 'nali',
      /* Uttarakhand hills (Garhwal, Kumaon): 1 nali = 240 sq yd = 2,160 sq ft; 1 nali = 16 mutthi (135 sq ft).
         Plains districts (Dehradun, Haridwar, Udham Singh Nagar) use bigha with local values: user's own value. */
      variants: [{ id: 'std', f: 2160, varies: true }],
      units: [{ id: 'nali', main: true }, { id: 'mutthi', of: ['nali', 16] }],
      chain: ['nali', 'mutthi'], pri: ['hectare', 'sqm', 'sqft'], def: 'nali' },

    { id: 'jk', main: null,
      /* Jammu & Kashmir: 1 kanal = 20 marla = 5,445 sq ft; 8 kanal = 1 acre. */
      units: [{ id: 'kanal', f: 5445 }, { id: 'marla', of: ['kanal', 20] }],
      chain: ['kanal', 'marla'], pri: ['acre', 'hectare', 'sqft'], custom: 'bigha', def: 'kanal' },

    { id: 'mp', main: null,
      /* Madhya Pradesh records (khasra/B-1) are in hectare. Bigha differs by district: user's own value only. */
      units: [], chain: [], pri: ['hectare', 'acre', 'sqft'], def: 'hectare' },

    { id: 'gj', main: 'vigha',
      /* Gujarat: 1 vigha = 16 guntha = 17,424 sq ft (most of Gujarat). Saurashtra/Kutch can differ: user's value. */
      variants: [{ id: 'std', f: 17424 }],
      units: [{ id: 'vigha', main: true }],
      chain: ['vigha', 'guntha'], pri: ['guntha', 'are', 'hectare', 'sqyd'], def: 'vigha' },

    { id: 'mh', main: null,
      /* Maharashtra 7/12 extract: hectare-are (H-R); also guntha (1/40 acre) and acre. */
      units: [], chain: ['acre', 'guntha'], pri: ['guntha', 'are', 'hectare', 'acre'], def: 'guntha' },

    { id: 'ka', main: null,
      /* Karnataka RTC (pahani): acre and gunta (1/40 acre); cent on the coast (Dakshina Kannada, Udupi). */
      units: [], chain: ['acre', 'guntha'], pri: ['guntha', 'acre', 'cent', 'sqft'], def: 'guntha' },

    { id: 'ap', main: null,
      /* Andhra Pradesh: 1 ankanam = 72 sq ft (8 sq yd); cent (1/100 acre), acre; sq yard is called gajam. */
      units: [{ id: 'ankanam', f: 72 }],
      chain: ['acre', 'cent'], pri: ['cent', 'acre', 'sqyd', 'sqft'], def: 'cent' },

    { id: 'tg', main: null,
      /* Telangana: acre and gunta (1/40 acre = 121 sq yd); house plots in sq yard (gajam). */
      units: [], chain: ['acre', 'guntha'], pri: ['guntha', 'acre', 'sqyd', 'sqft'], def: 'guntha' },

    { id: 'tn', main: null,
      /* Tamil Nadu: 1 ground = 2,400 sq ft (house plots), 1 cent = 435.6 sq ft; patta in hectare-are.
         Old delta units (Thanjavur area): 1 kuzhi = 144 sq ft, 1 kaani ≈ 1.32 acre, 1 veli = 5 kaani ≈ 6.6 acre.
         These old units differ from district to district, so they carry the badge. */
      units: [{ id: 'kuzhi', f: 144, varies: true }, { id: 'kani', f: 1.32 * 43560, varies: true }, { id: 'veli', f: 6.6 * 43560, varies: true }],
      chain: ['acre', 'cent'], pri: ['ground', 'cent', 'acre', 'hectare', 'are'], custom: 'kuzhi', def: 'ground' },

    { id: 'kl', main: null,
      /* Kerala: cent (1/100 acre) for plots; land records in are and hectare (1 are ≈ 2.47 cent). */
      units: [], chain: ['acre', 'cent'], pri: ['cent', 'are', 'hectare', 'acre', 'sqft'], def: 'cent' },

    { id: 'other', main: null,
      units: [], chain: [], pri: ['acre', 'hectare', 'sqft'], def: 'acre' }
  ];

  /* Everyday things to compare an area with (sq ft) */
  var COMPARE = [
    { id: 'pitch', f: 66 * 10, icon: '🏏' },              // cricket pitch 22 yd × 10 ft
    { id: 'badminton', f: 13.4 * 6.1 * M2, icon: '🏸' },  // doubles court 13.4 m × 6.1 m
    { id: 'flat', f: 900, icon: '🏠' },                   // a typical 2BHK flat, about 900 sq ft
    { id: 'kabaddi', f: 13 * 10 * M2, icon: '🤼' },       // men's kabaddi court 13 m × 10 m
    { id: 'football', f: 105 * 68 * M2, icon: '⚽' }      // football field 105 m × 68 m
  ];

  /* Which state to open with for each site language (until the user picks one) */
  var LANG_STATE = { en: 'up', hi: 'up', ur: 'up', bn: 'wb', mr: 'mh', gu: 'gj', pa: 'pb', or: 'or', ta: 'tn', te: 'tg', kn: 'ka', ml: 'kl' };

  /* Units the plot tab measures sides in (ft per unit) */
  var LEN = [{ id: 'ft', f: 1 }, { id: 'm', f: 1 / 0.3048 }, { id: 'yd', f: 3 }];

  return { SQM: SQM, STD: STD, STATES: STATES, COMPARE: COMPARE, LANG_STATE: LANG_STATE, LEN: LEN };
})();
