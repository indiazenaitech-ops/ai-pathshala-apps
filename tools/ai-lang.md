# A language file of the AI assistant: `ai/js/lang/<code>.js`

The home page of apnipathshala.ai is a small talking assistant that runs in the browser (no AI model): it matches words to the
site's more than 200 free tools, does sums and opens pages. English and Hindi are in `ai/js/strings.js`. Each of the other ten languages is
one file of plain data: `export default { ... };`. No functions, no imports. UTF-8 without BOM, LF line ends.
Check: `node tools/tests/_ai_lang.check.mjs <code>`; one question: `node tools/tests/_ai_lang.check.mjs <code> --ask "..."`.

## 1. The texts
Same keys as `STR.en` in `ai/js/strings.js`, same meaning. Read BOTH the English and the Hindi there. Where English has a function,
the file has a text with {places}:

    stop            the full stop of the language: '।' for bn, or, pa; '.' for mr, gu, ta, te, kn, ml; '۔' for ur
    rupees, times   the word for rupees, and "times" as said in "12 times 8" (both are only read aloud)
    og              "Just say what you need", for the share picture (short)
    ui              every key of STR.en.ui except heard, thinking, close, no3d, page_desc (not used). open_x: '... {x} ...',
                    list_h: '... {n} ...', of: '{a} of {b}', min: '{n} min'. more_p and visits keep {n}.
                    app_name: the brand as this language's site writes it (COMMON.<code>.brand in shared/edu.js) + "assistant"
    faq             5 pairs [question, answer]; the first answer keeps {n}. In "Which languages does it understand?" say: this
                    language and English, typed or spoken, and that the tools work in 12 Indian languages
    greet           4 greetings: after midnight, morning, afternoon, evening. ask: 'What do you need to get done?'
    try             5 example questions, short (they are buttons, at most 30 characters): make a GST bill; 18% GST on 4,500;
                    make a PDF smaller; how does UPI work; show me anything. Each MUST work when it is asked
    micBlocked micNone micNet notHeard empty switched ("Now we speak <language>. What do you need?") opening more noMore hello thanks
    who can learn course menu unknown divZero explore ({n})
    onlyN           [for one card, for {n} cards]        best   ['One other fits too.', '{n} others fit too.'], said after the tool
    time            'It is {part} {time}.' {time} is 6:05   parts  4 words that make sense before or after it: night, morning, afternoon, evening
    date            {day} {d} {month} {y}                days   7, from Sunday     months  12, from January
    surprise        'Try {x}' ({x} is the tool and what it does, it ends with its own full stop)      category '{c}: {n} tools. ...'
    lesson          ['There is a {m} minute lesson on that: {t}', 'There is a short video on that: {t}'] ({t}: the title, English or Hindi)
    gstAdd          {a} + {r}% GST: tax {x}, total {t}. {usual} stands where `usual` goes; it is empty when the person named a rate
    gstOut          {a} includes {r}% GST: base {b}, tax {x}, {usual}         usual  e.g. ' (usual rate)' with its leading space
    emi             loan {p}, {r}% interest, {n} months, EMI {e}, interest in all {i}
    outOf {a} {b} {p}: "{a} out of {b} is {p}%."       pctOf {p} {a} {r}: "{p}% of {a} is {r}."        age {y} {m} {d}
    cats            13 names. Use the names the site already has: cat_* / hub names in shared/home-strings.js (keep them short)

How to write: the way a friendly, educated person talks to anyone: everyday words, short sentences, polite form. Words people really
use (GST, PDF, EMI, UPI, photo, resume, tool as the site writes it in that language) rather than pure dictionary words. Translate the
sense, not word by word. Digits 0-9 always. No dashes as punctuation. The assistant is a helper, not a person: avoid forms that give
it a gender where the language allows it. Look how `catalog/<code>.js` and `shared/home-strings.js` say things and stay with the same terms.
Never promise what the English does not say.

## 2. The words people use: `words` and `ends`
The rules in `ai/js/brain.js` know English, Hindi and romanised Hindi (Hinglish). `words` says which of THOSE words each word or phrase
of this language stands for; the question is rewritten with them, in the order it was said, and then the same rules answer it:

    words: {
      _: 'words with no meaning here (please, I, want, one, for ...)|...',
      'bill': 'বিল|বিলের',  'rent receipt': 'ভাড়ার রসিদ|...',  'kholo': 'খোলো|খুলুন|...',
      'ka': 'এর|র',  'me se': 'এর মধ্যে|মধ্যে|থেকে'
    },
    ends: 'টা|টি|গুলো|এর|র|কে|তে'

- The key is what the rules look for (read brain.js: the regular expressions in `ask` and `sums`, SYN, CAT_WORDS, STOP; ways.js: WAYS, ABOUT, NONE; tool names, tags
  and descriptions in `catalog/en.js` are searched too). Several keys may be the same idea; one phrase may stand under one key only.
- Longest phrase wins. A word that is not in the list stays as it is and is still looked for in the tools' names in this language.
- `ends`: endings that may be taken off a word before it is looked up (case endings, plurals, emphasis), at most two, one after another.
  Only regular ones; at least two letters of the word must remain. A star at the end of a word means any ending: 'ரசீத*'. At least 3 letters before
  a star, and make sure no other common word begins that way.
- Indian word order is the Hindi one, so use the Hinglish pattern words: "4500 ka 18%" (ka), "60 me se 45" (me se), "7 ka pahada",
  "upi kaise kaam karta hai", "gst hatao" (remove), "9% 5 saal" (saal, mahine), numbers "lakh", "crore", "hazar", "sau", rupees "rupaye", "%": 'pratishat',
  born 'janm', age 'umar', months 'january' ... 'december', sums 'plus', 'minus', 'guna', 'divided by', "how much is it" 'kitna hota hai'.
- Digits of the script are turned into 0-9 by themselves; '₹', '%' and Latin words (PDF, GST) stay.
- Put in: everyday spellings and spelling variants, spoken forms, polite and familiar verb forms, borrowed English words in this script
  (কোয়েশ্চেন, ফটো, রেজ্যুমে ...), and the most common ways to type the language in Latin letters when they cannot be mistaken for an English or
  Hindi word that means something else (e.g. 'venum' in Tamil).
- Cover the whole site, not only the listed questions: go through every tool in `catalog/<code>.js` and ask yourself how somebody would ask
  for it. A good file has 300 to 600 keys or more, with several ways each.
- Names of the 12 languages: 'english', 'hindi', 'tamil', 'telugu', 'kannada', 'malayalam', 'marathi', 'bengali', 'gujarati', 'punjabi', 'odia', 'urdu'.
  "Speak in Hindi" must become 'hindi mein bolo'.

- A key may be a short wish of several known words: 'who sits where exam': '...' finds the seating chart, because `ways.js` knows that wish. Better one such
  line for a common wish than ten loose words.

## 3. The questions: `tools/tests/ai-questions/<code>.json`
`{ "<intent>": ["way 1", "way 2", "way 3"], ... }` for every intent in `tools/tests/ai-intents.json` ("en" is the question in English, the rest is
what has to happen). Write them FIRST, the way real people say or type them, different from each other (not the same words reordered), at
least one spoken/colloquial. Then make the words fit the questions, never the questions the words.
Plus `"_tools"`: at least 40 pairs `["question", "slug"]` for tools all over the catalog (3 or more from every category), the slug that has to come
first; `"slug|slug"` when two are just as right.
And `"_asks"`: the same pairs, a long list of how people ask who do not know the name of the tool. At most two in a hundred may be wrong (a new tool may take one over).

## Added on 25 December
- `nums`: a number of two words ("ఇరవై ఐదు") is found too. A number in words counts before a unit (lakh, percent, years), after the percent word, and in a sum of two numbers ("fifteen plus five"). No phrases such as 'rs 21' are needed for that.
- "4 hazar 500" is 4,500; "15 pratishat 2000 ka", "2000 se 15 pratishat" and "1000 par 18 pratishat" are sums. "25 me se 10 reduce" is a minus; "reduce" alone stays a job for a photo or a PDF.
- The key `something` stands for things the site does not do (songs, tickets, phone numbers): the answer is then "no tool yet" and not a card that only looks like it.
- `_tools` in the questions file may have a third part: what the answer must say, e.g. `["...", "percentage-calculator", "300"]`.

## Hindi, and how words are matched by sound
English and Hindi texts are in `strings.js`. The words of spoken Hindi are in `lang/hi-words.js` (`words`, `ends`, `nums`, the same form as here), in Devanagari and in
Latin letters ("kiraya"). To add what people say: put the wording under the key it belongs to. A wording may stand under one key only: `node tools/tests/_ai_voice.check.mjs` tells.

A word that no table knows is compared by its sound (`sound.js`) with the words of the table and the names of the tools, in all languages: another spelling of the same word, two words
that are one, a small typing mistake. So a table needs the word once, not every way of writing it. Under the key `something` stand things the site has no tool for (tickets, pizza, the
weather): they stop a near word from being taken for them.

Four texts belong to listening: `ui.again` (say it again), `ui.speak_in` ("Speak in <this language>", in this language), `nearly` (not sure, did you mean one of these?) and
`notHeard`. `ui.theme` is the name of the light/dark button.

## Added on 31 December
- **Festivals.** `ai/js/facts/<code>.js` has the words for a festival under `fests` (they were in `hol`, which now holds only holidays) and `page`: the name of the page
  `calendar-<year>/festivals/` without the year, the same as `T[code].name` in `tools/festivals.js`. The answer with a festival's date gets a button to its place on that page
  (`FEST` in `facts.js`: addresses only; the dates come from the planner, as on the page). "Festivals 2027", "list of festivals" open the page (`LIST`: words for a list, all, calendar).
  The word for a fast (vrat) means nothing there, it stands in `_`. `_ai_facts.check.mjs` compares names and addresses with the page. A new year: nothing to do here once planner and page have it.
- **A part of a tool**: `PARTS` in `ways.js` ("tool#part: ways"): "sip calculator" opens the EMI tool at SIP. It looks at the question as typed and at its known words, so give a language the
  exact key (`stopwatch`, `sip`, `ratio`), not a general one (`timer`), when the tool has such a part.
- **English words in Indian letters** (`LOANS` in `ways.js`, "sound:word"): write the sound as `sound.js` hears it, not as English spells it: it makes "ay", "ai" and "ei" one sound (e), "ph" is f. A word that is also
  a word of one of the languages may not stand there (kamara is a room, not a camera): put it into that language's file then.
- **Boy or girl before birth**: no tool and no guess. `boygirl` in each language file: boys;girls;words that make it that question;or. "Will it be a girl" counts even without "or". Questions: `BABY` in `_ai_lang.check.mjs`.
- **The sound of a video, MP3** (`mp3-converter`): the file names stand under `mp3` and `mp4`, written with a gap before the digit ("एमपी 3": a digit is split off before the table is read); "only" is `sirf`. In
  many languages one verb means both "take out" and "take away". "Take the audio out of the video" is `extract audio` (the converter), "take the sound away" is `remove` (the Video Cutter): give the whole
  phrase, not the verb alone, and ask both questions afterwards. A recording that is to become an MP3 is `recording mp3`; `record` alone leads to the recorder. A song is `gaana` where nobody plays songs here.
- **Songs and videos from YouTube, Instagram, Spotify**: no tool, in every language (the lines with `ytmp3` and `!download` in `NONE`). The words needed for that are `youtube`, `instagram`, `spotify`, `download`, `gaana`.
- **Sound off, a song into a video** (`off`, `video sound off`, `add song video`): "switch the sound of the video off" is the Video Cutter; putting a song into a video has no tool here. AVI, WMA and AMR files get
  the honest "no tool" too: neither the converter nor the cutter can read them (tried in Chrome on 31 December 2026).
- **`ways.js` is nearly full** (at most 63,500 bytes with gzip -9, 63,490 now: whoever adds a rule takes an old one out, or has the limit raised first): a word and its plural with "s" need not both be listed (`stem()` makes them one), a word of `ABOUT` that stands in a way of the same tool
  counts already and is not written again, and no `(?<=` or `(?<!` in a rule (old iPhones). `^whole question^` goes before the
  other rules only as `!^whole question^`.
- **"Puzzle" alone** leads to the jigsaw with three other games next to it; a word in front (number, word, block, hidden) decides for another one.
- **Fractions**: the word itself is the key `fraction`; with `plus`, `minus`, `guna`, `divide`, `simplify`, `mixed`, `decimal` or `steps` beside it the Fraction Calculator comes, with a word for learning, teaching or a picture
  the Fraction Lab. Two fractions divided ("1/2 ÷ 3/4") go to the calculator and never get an answer of the assistant's own: read from left to right that is another number.
- **Numbers in words** (`number-to-words`): `amount in words` for the whole phrase ("the amount in words", "on the cheque in letters"), `in words` for the ending alone, `roman numeral` (with number or digit) and `roman` (the bare word: it is also
  "Roman Urdu"), `million`, `billion` (100 crore: where that number is also the word for Arabia, only in a phrase, "one arab", "how many arab"), `how many zero`, `cheque write` (the word for a bank cheque is also "check the mic": never alone). "Numbers 1 to 100 in words", number names and a chart are the printable chart (`charts/numbers-1-to-100/`).
- **A photo cut, turned, written on** (`photo-editor`): `photo crop`, `photo rotate`, `photo write on`, `round`, `arrow`, `screenshot`, `black white`, `brightness`, `equal part`, `hide` and `number hide` (covering a number; a face goes on to `face blur`). A name or a logo on a photo stays `photo watermark`, a date `photo date add`, KB and centimetres
  the resizers, pieces to put together again the jigsaw.
- **PDF and Word** (`pdf-to-word`, both ways): `word file` or `word` beside `pdf`; give "Word" with the endings people add (from Word, into Word), it must not become `words`, and "word search" stays the puzzle. `pdf text change`: writing inside a PDF is to be changed. A scan or a photo of a page is text recognition (`image to text ocr`, `ocr image`). PDF to Excel
  and Excel to PDF have a tool of their own (next line); Excel to Word, PowerPoint to PDF and PDF to PowerPoint get the honest "no tool".
- **PDF and Excel** (`pdf-to-excel`, both ways, also CSV): `pdf` beside `excel` is enough, in either order, and so is `statement` or `bank statement` beside `excel`. `photo` or `scan` beside `excel` goes to
  `image-to-text`: the text recognition reads the table of a picture and keeps it as CSV. Excel to CSV, CSV to Excel, XLS to XLSX and "teach me Excel" have no tool (`NONE`): the tables here open CSV, none of them saves an Excel file. The password of a statement is `pdf-compress-convert`. In the files give Excel and PDF with their endings.
- **A note written at once** (`online-notepad`): the keys are `notepad` (the word itself), `note write` (write, save, a new note) and `notepad write save` ("write something and keep it", "write on an empty
  page", "write down a phone number": give the whole phrase, because the words for "something" stand under `kuch bhi` or `surprise`). `$nn` in `WITH` holds the words that make it another tool: spoken
  (`voice-to-text`), questions to notes (`ask-your-notes`), counted (`cash-counter`), by hand, a lock (`private-diary`), jobs, expenses, a budget, a loan. A plain "write and keep" that people also say of money is `kuch write save`; `save` alone is no key (it brought the notepad for "save the video").
  In Hinglish `likhna` is one of the little words (STOP in brain.js): "kuch likhna" stands as a phrase in `hi-words.js`. "My notes", "where are my notes" and "show my notes" lead here, a search in them to `ask-your-notes`. In Urdu "notes" is also a notice: only "note" leads here.
- **Playing cards**: the word for playing cards is `taash` ("to play cards": `taash game`), no longer `solitaire` or `score sheet`. Bare it brings Solitaire first with Call Break beside it; with `computer`, `four` (the key for "four people"; `char` also finds the making charges of gold), a friend,
  `with computer`, spades or hearts it is Call Break; with `alone` Solitaire; with score or points the score sheet. `rummy`, `teen patti`, `poker` are keys of their own and get the honest "no tool"
  (`NONE`, with `!`), as do cards for money (`money` beside `taash`), gambling (`jua`), uno, bridge, 29 and the like; their score still goes to `score-sheet`: give "rummy score" as a phrase there. "Download" of a game we have (`ludo`, `chess`, `carrom`, `call break`) shows our game; other downloads get "no tool". In Gujarati and Urdu the word
  for rummy means something else too (played; the stoning at the Hajj): only whole phrases stand there.
- In `"_asks"` the slug `"-"` means: nothing here fits, and no card may come.
