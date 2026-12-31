# AI Pathshala Apps: build contract

A free library of web apps for everyone in India: classroom apps for schools and colleges, plus tools for
work and business, marketing and creators, and everyday use ("free AI & productivity tools: learn, teach, work"),
from the YouTube channel **AI की पाठशाला** (https://www.youtube.com/@Apni_Pathshala_AI). The site is static HTML/CSS/JS. It is
published on GitHub Pages, and teachers can also download it as a ZIP and open it from disk with
no internet (`file://`). Students use it on smartboards, laptops, cheap Android phones and in every
browser. **No backend, no accounts, no fees, no API keys, no ads, no tracking.**

Project root: `C:\Claude\projects\edu_apps_library`

```
index.html, shared/home.js, shared/home-strings.js   library home (do NOT edit)
catalog.js                                           generated from apps/*/meta.json (do NOT edit)
shared/edu.css   design system (tokens + classes)   (do NOT edit)
shared/edu.js    window.EDU runtime: i18n, shell, helpers (do NOT edit)
apps/_template/  minimal example app: copy it
apps/<slug>/     ONE folder per app: index.html, app.js, strings.js, meta.json, optional content.js / data*.js
tools/verify.js  automated checks (static + 12 languages + interaction test + file:// + screenshots)
tools/tests/<slug>.test.js   Playwright interaction test for the app
```

## Hard rules
1. Only create or modify `apps/<your-slug>/**` and `tools/tests/<your-slug>.test.js`. Never touch
   `shared/`, `index.html`, `catalog.js`, other apps, or git. If you find a bug in `shared/`, work around it
   locally and report it in `shared_issues`.
2. Don't start servers with the preview tools and don't use any browser pane. `node tools/verify.js <slug>`
   runs headless Chrome for you. You can also write throwaway Playwright scripts in your scratchpad
   (`require('C:/Claude/projects/edu_apps_library/tools/node_modules/playwright-core')`, Chrome at
   `C:/Program Files/Google/Chrome/Application/chrome.exe`).
3. Use classic `<script src>` only. No ES modules, no bundlers, no npm in the app, and no `fetch()` of local
   files, because file:// would break. Put data in `.js` files that set `window.SOMETHING = ...`.
4. External libraries are allowed only when they really need to be there (ML, Python, SQLite, QR). Load
   them from `cdn.jsdelivr.net`, `unpkg.com` or `cdnjs.cloudflare.com` with a **pinned version**. Add
   `"internet"` to `meta.needs` and show a friendly translated "loading…" state and an offline/error message
   if the library can't load. Prefer zero dependencies; most apps need none.
5. Everything runs on the device. Never send user data anywhere. Persist with `EDU.store('<slug>')` only.
6. Script order in index.html: `../../shared/edu.js` → `strings.js` → (`content.js`/`data.js`) → `app.js`.
   `index.html` must have `<main id="app">` and link `../../shared/edu.css`. `app.js` calls
   `EDU.init({ slug: '<slug>', title: 'app_title' })` before rendering.

## Languages: all 12, always
`en hi bn mr gu pa or ta te kn ml ur` (Urdu is right-to-left).
- **Every** visible string (buttons, labels, headings, help text, placeholders, aria-labels, option labels,
  messages, chart labels, canvas text, sample/default content) comes from `strings.js` via
  `data-i18n="key"` / `data-i18n-placeholder` / `data-i18n-title` / `data-i18n-aria-label` /
  `data-i18n-html` attributes, or `EDU.t('key', {vars})` in JS.
- `strings.js` sets `window.APP_STRINGS = { en: {...}, hi: {...}, ... }` with **identical keys** in all 12
  languages. It must include `app_title` and `intro`. Use placeholders like `{n}`, with the same set in every language.
- Larger localized content (quiz questions, scenarios, sample texts, word lists, datasets labels) goes
  in `content.js`: `window.APP_CONTENT = { en: <shape>, hi: <same shape>, ... }`. verify.js checks that all
  12 languages have the same structure.
- Common words already exist in `EDU.COMMON` (you can use them directly via `t()` / `data-i18n`):
  library brand language theme print reset start stop pause resume next previous save download upload copy
  copied clear add delete edit close cancel done yes no help score correct wrong try_again share fullscreen
  import export loading settings search example result total saved_local needs_internet needs_camera
  needs_mic no_voice confirm_reset offline_ready.
- Write **natural, simple language** that a Class 6 student or a non-English-medium teacher understands.
  Don't translate word by word. Keep widely used English tech words in Latin script where Indians normally do
  (AI, Python, SQL, CSV, QR, URL, WhatsApp), and keep familiar loanwords (कंप्यूटर, डेटा). Use the correct
  script for each language; verify.js rejects, for example, Devanagari inside Bengali. Numbers use Latin
  digits (`EDU.fmt(n)`).
- Re-render all dynamic UI on language change: `EDU.onLang(render)`. User-typed content is never
  translated. Mark user content and code areas `class="no-i18n"` so the checker ignores them.
- RTL: use logical CSS (`margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`)
  and never `left`/`right` for layout. Canvases aren't mirrored, and that's fine.

## Outside India
The same tool also serves visitors who chose another country (`world/`). For everybody else nothing changes. So:
- Money: write "₹" in a text (`t()` puts the country's sign there) and `EDU.cur` in scripts, never a fixed sign; numbers with `EDU.fmt` or `new Intl.NumberFormat(EDU.tag, ...)`, never a fixed `'en-IN'`.
- Example amounts: `EDU.sample(220)` (a believable amount there, only for examples). A date in numbers can be read the wrong way round: `EDU.dayText(y, m, d)`; `EDU.mdy` says whether people there write the month first.
- An English text that is wrong abroad (GST, UPI, PIN code, lakh, festivals): its other version in `window.APP_WORLD = { key: '...' }` at the end of `strings.js`, with the same placeholders. A field or line only for India: `data-in` on
- The same files also stand on toolsforeveryone.ai, without sign-in and without any page of ours that is not a tool (`tools/build_world_site.js`): link another tool as `../<slug>/`, write our name as `t('brand')`, and take libraries only from jsDelivr, fonts only from Google Fonts' address (the builder swaps it for Bunny's). Any other company needs a line in `tools/world/pages.js` (privacy).
  the element. In scripts: `EDU.abroad`. Common Indian first names and "Class 7" are changed by themselves in `t()`.
- Paper: the US, Canada, Mexico, the Philippines and some others print on Letter (216 x 279 mm: 6 mm wider, 18 mm shorter), not A4. `EDU.paper()` knows which one: the person's own choice, else the country, else (only on
  toolsforeveryone.ai) the clock; in India always A4, with no choice shown. A tool that prints a full page says `paper: true` in `EDU.init`: the choice stands in its More tab, its `@page { size: A4 ... }` becomes Letter, "A4" and "A5" in its texts
  become "Letter" and "5.5 × 8.5 in" (never in a text that names Letter itself), and it draws itself again (onLang, then `EDU.paper.onChange(fn)`). `paper: 'own'`: the tool has its own paper field, which starts from `EDU.paper.pick(saved)` and calls
  `EDU.paper.set('a4' or 'letter')`; the tool saves the value itself only when `EDU.paper.pick(saved)` does not give it already (India), else the choice from abroad would stay after a return to India; it takes a choice made elsewhere in `EDU.paper.onChange` (Back button, second tab). `paper: 'print'`: the choice in the More tab, but the texts keep "A4" (it is the shape of a picture there). Sizes: `EDU.paper().w`, `.h`, `.css`, `.half` (A5 or half a Letter page), `EDU.paper.page('10mm', 'landscape')` (the rule), `EDU.paper.rows(34, 7)` (34 rows of 7 mm on A4: how many here); in CSS
  `var(--paper-w)`, `var(--paper-h)` and `:root[data-edu-paper="letter"]`. A `<style>` with an id is the tool's own: its `@page` is left alone. On A4 nothing may move, not by a hair; things with a real size (photos, cards, labels, rulers) keep it.
  A new tool that prints gets a line in `tools/tests/_paper_tools.js`. Check: `node tools/tests/_paper.check.js --only <slug>` (Letter), and with `--against <folder of the version before>` that A4 is unchanged.
- A whole other sample text and other fields by country: `apps/resume-builder` (`APP_CONTENT_WORLD` at the end of `content.js`, `W` in `app.js`).
- A tool that makes no sense elsewhere (GST invoice, government exams): its slug goes into `WORLD.india` in `shared/edu.js`.
- Check: `node tools/tests/_world.check.js --only <slug>`.

## EDU runtime API (shared/edu.js)
```
EDU.init({slug, title:'app_title', wide:false})   builds header (brand, ← All apps, title, language picker, theme) + footer
EDU.t(key, vars) · EDU.apply(rootEl) · EDU.onLang(fn) · EDU.lang · EDU.setLang(code) · EDU.LANGS · EDU.langInfo(code)
EDU.store(ns) → {get(k, default), set(k, v), remove(k)}        JSON in localStorage, never throws
EDU.el(tag, {class, text, i18n:'key', html, onclick, style:{}, dataset:{}, ...attrs}, ...children)
EDU.$(sel, root) · EDU.$$(sel, root) · EDU.esc(str)
EDU.toast(msg) · EDU.modal(contentElOrHtml, {title, onClose}) → close()
EDU.download(filename, textOrBlob, mime) · EDU.downloadCanvas(canvas, name) · EDU.pickFile(accept) → File · EDU.readText(file)
EDU.copy(text) · EDU.share(url, title) · EDU.pack(obj) → urlSafeString · EDU.unpack(str) → obj|null
EDU.csv.parse(text) → rows[][] · EDU.csv.stringify(rows) → text (with BOM, Excel-friendly)
EDU.fmt(number, Intl opts) · EDU.randInt(a,b) · EDU.shuffle(arr) · EDU.pick(arr) · EDU.clamp(v,lo,hi)
EDU.speak(text, {lang, rate, pitch, onend, onboundary}) → Promise<bool> (false = no voice for that language; show t('no_voice'))
EDU.stopSpeaking() · EDU.getVoices() · EDU.voiceFor(voices, code) · EDU.recognizer({lang, interim, continuous}) → SpeechRecognition|null
EDU.fullscreen(el?) · EDU.theme() → 'light'|'dark' · EDU.onTheme(fn) · EDU.css('--primary') → color string
```
Canvas apps read colors with `EDU.css('--text')`, `--primary`, `--accent`, `--c1`…`--c8`, `--border`, `--surface`
and redraw on `EDU.onTheme(...)`, so dark mode works.

## Design (shared/edu.css)
Use the classes below and don't restyle the shell:
`card panel callout(.accent/.success/.danger/.warning) btn(.btn-primary/.btn-accent/.btn-danger/.btn-ghost/.btn-sm/.btn-lg)
seg (segmented buttons with aria-pressed) tabs chip badge field check row stack grid grid-2 grid-3 split
table scroll-x stage big-number muted small tiny progress kbd present print-only no-print`.
Tokens: `--bg --surface --surface-2 --text --muted --border --primary --primary-soft --accent --accent-soft
--success --danger --warning --info --c1..--c8 --radius`.
- Design mobile-first. At 390 px wide nothing may scroll sideways; wrap tables in `.scroll-x`. Make touch
  targets ≥ 40 px and use pointer events (mouse + touch + stylus).
- It must also look good on a projector or smartboard: big, high-contrast, and fullscreen-friendly
  (`EDU.fullscreen()`) where useful.
- Add print styles for anything teachers print (worksheets, certificates, report cards, plans).
- Accessibility: real `<button>`s, `<label>` for inputs, `aria-live` on results, works from the keyboard. What a finger does on a picture (drag, tap a spot) needs a second way:
  buttons, a slider or number boxes; where that cannot be (drawing), say on the page that it needs sight. `aria-pressed` only on a button; a `role="grid"` has rows; a box that scrolls has
  `tabindex="0"`, a role and a name; small grey text reaches 4.5 : 1. Check: `node tools/tests/_access.check.js --only apps/<slug>/`.

## The frame: the tool fills the screen (26 December 2026)
`shared/edu.js` builds one frame around every app: the header, the tool, and a bar of tabs (a dock at the bottom of a phone, in the header on a wide screen):
Home, Tool, How to use, Settings (only when the app has one), More (related tools, about, links). The first screen belongs to the tool.
- **Instructions never sit in the page.** `.edu-intro` and help `<details>` directly under `<main>` go into "How to use" by themselves. Anything else that explains
  (nested help, "What is happening inside?", ideas for the classroom, discussion questions, long notes): `data-edu-pane="how"` on it.
- **Settings** (names, level, number of players, sound, colours ...; things people set once): `data-edu-pane="settings"` on the block. On a phone it moves into the Settings
  tab; on a wide screen it stays where it is. Never for something needed on every turn, or for the main input of a tool.
- **A long tool in parts**: `data-edu-view="string key"` on two or more blocks shows them one at a time on a phone, with a row of buttons (blocks with the same key belong
  together; no key = the block's own `<h2 data-i18n>`). `<main data-edu-views="wide">`: on a wide screen too. A block that the script un-hides, scrolls to
  (`scrollIntoView`) or reveals (`EDU.pane.reveal(el)`) comes to the front. An input and the answer it changes belong in the same part.
- **A part by its address**: `var part = EDU.part({ stopwatch: 'stopwatch' }, function (what, name, again) { open it })` as the last line of the start makes `apps/<tool>/#stopwatch` open that part, also when the page is open already (without a
  function the values are `data-edu-view` keys). Without a known name in the address nothing changes. When the visitor goes to another part by hand: `part.leave(what)`, so that a reload stays there. A part that needs other settings only
  lends them (`lend()` in the Image Compressor): what the visitor chose before stays kept. Check: `node tools/tests/_entries.check.js --part parts` and `--part saved`.
- **Sizes**: `--edu-h` = the free height for a tool; a board: `width: min(100%, calc(var(--edu-h) - 180px))`. Anything fixed or sticky at the bottom: `bottom: calc(8px + var(--edu-dock, 0px))`.
- **Look**: dark glass is the standard, light for those who pick it: colours only through the tokens of `edu.css` (`--surface`, `--text`, `--holo` = the colour of the
  category ...), never a fixed `#fff` or `#000` on a surface. Paper is white: `edu.js` puts the light look on while printing.
- **Checks**: `node tools/tests/_frame.check.js [--only a,b] [--shots] [--full]` (every app, phone and desktop, 20 s for 25 apps; pictures in `tools/shots/frame/`). In an
  interaction test `page.click('#x')` opens the tab or part that holds `#x` first; `page.locator(...)` and `page.evaluate` do not: call `EDU.pane.reveal('#x')`.

## Pedagogy and quality bar
- It's a **complete, genuinely useful app**, not a demo. Sensible defaults and sample data make it useful
  within 5 seconds. Edge cases (empty input, huge numbers, bad files) never crash it.
- Top of page: a one-line `intro` explaining what students learn. Add a `<details class="card">` "How to use / Ideas for
  the classroom" section with 3–6 tips, including one classroom activity. AI apps also explain "what's happening inside"
  in simple words.
- Facts, formulas and terminology are correct and aligned with NCERT/CBSE where relevant. Content is age-appropriate.
  Use Indian context: names, places, ₹, examples.
- State is saved to `EDU.store` where users would expect it to survive a reload, and there's a Reset.

## meta.json
```json
{ "slug": "<slug>", "icon": "<one emoji>",
  "category": "learn-ai|teacher-tools|math|science|coding|languages|study-skills|digital-safety|business|marketing|everyday",
  "grades": "6-12" | "UG" | "all", "audience": ["student","teacher"], "needs": [] /* subset of camera, microphone, internet, speech */,
  "tags": ["english", "search", "keywords"],
  "title": { "en": "...", "hi": "...", ... all 12 },   /* ≤ 32 chars in en; same as app_title */
  "desc":  { "en": "...", ... all 12 } }               /* one sentence, ≤ 140 chars */
```
Categories. School library: `learn-ai` (Learn AI), `teacher-tools`, `math`, `science`, `coding`, `languages`
(Languages & reading), `study-skills`, `digital-safety`. For everyone else:
- `business`: Work & business (teams, meetings, HR, finance, invoices)
- `marketing`: Marketing & creators (campaigns, social media, SEO, content, branding)
- `everyday`: Everyday tools (PDFs, images, text, calculators, privacy-safe utilities)
- `data`: Data & analytics (CSV, charts, pivots, statistics for work and study)
- `games`: Games & fun (Indian board games, puzzles, brain games, party and family games, creative toys)
- `team`: Team games (for a team at work on a Zoom, Meet or Teams call, a class or a family far apart)

The home page shows the categories as tiles; each category has its own topic page (`free/<id>/`, see `tools/hubs.js`),
and a published app appears on its category's page by itself. Whether an app is also listed on a task page (PDF tools,
calculators ...) or an audience page (students, teachers, shops ...) is decided in `tools/hubs.js`, which app builders
do not edit: say in your report which of those pages your app belongs on.

Apps in `games`:
- `"grades": "all"`, `"audience": ["student", "teacher"]`. Family-friendly content only (children use the site).
- No gambling or betting mechanics (no Teen Patti/Rummy for stakes, no coins or points that look like money, no loot
  boxes), no endless-play hooks: every game has a natural end (a match, a level, a puzzle). Online play only with friends who have the room code
  (the owner's wish, 27 Dec 2026): never with strangers, no public list of rooms, no chat.
- Pass-and-play on one device and a computer opponent where the game needs one; works with touch, mouse and keyboard.
- **One game on several phones** (`shared/table.js`; examples `apps/ludo`, `apps/snakes-ladders`): a turn-by-turn game gets it by giving `window.EDU_TABLE_GAME`, the hook
  described at the top of `shared/table.js`, and one line `EDULive.table({ slug, game, button, before })`. The host's page keeps the game and checks every turn against the rules;
  dice come from one seed per turn, so nobody can throw twice. `state()` must be the same JSON on every phone. In the HTML: `tb-game` on the game's section, `tb-door no-table` on the
  place for the button, `no-table` on what does not belong in a room. Then one entry in `GAMES` of `tools/tests/_table.check.js`. A group game with secret roles or answers uses the
  room itself (`EDULive`, as in `apps/team-race`). The game on one phone must keep working.
- Share message: define your own key in strings.js, e.g. `wa_game: "{title}: a free game from AI Pathshala. No sign-up,
  no ads, works offline, in 12 Indian languages. Play here: {url}"` (all 12 languages) and pass
  `EDU.init({ ..., waKey: 'wa_game' })`.
- Background music comes from the frame (`shared/music.js`), a game does nothing for it: it starts softly at the first touch, the note in the header turns it off. A new game goes into the list of moods
  (`MOOD` in `shared/music.js`: calm, play or brisk; the check stops otherwise). In every other tool it is silent until somebody turns it on under More. A tool that listens, records, or plays sounds that must
  be heard: `EDU.init({ ..., music: false })`.
- Same quality bar: correct rules (state which regional variant you follow and offer the common house-rule toggles),
  sound effects off by default or easy to mute, `prefers-reduced-motion` respected, game state saved in `EDU.store`. A new category id must be added in `tools/verify.js`, `tools/build_catalog.js`, `tools/hubs.js` (its topic page),
`shared/home.js` and `cat_<id>` in `shared/home-strings.js`.

Apps in `team`: the rules for `games`, and
- There is no server. The host shares the screen; everyone else opens ONE link. The link (after `#`, never sent to any server) carries a seed, so each
  device works out the same board, card or round, in its own language; a result travels back as a short line pasted in the call chat. Never call it "live".
- Live rooms are an extra on top (`shared/live.js`, example `apps/team-race`): a button "Play live" opens a room with a code, answers arrive by themselves and the host
  decides who sees the scores. The game without a room must keep working. Only a room is called "live"; mark what does not belong in a room with class `no-room`.
  Never send a hidden score or a secret to the room "and just not show it": use `cards` for one person, `board` for what everyone may see.
  Checks: `tools/tests/_room.check.js`, `tools/tests/_live_<slug>.check.js`. How the data is kept: `firebase/API.md`, 10b.
- Same seed = same result on every device and in every language: own seeded generator, indexes instead of words, a version number in the link.
- Content that is right at work: nothing about body, religion, caste, politics, age, salary, drinking or relationships; nobody has to reveal something private.

Apps in `business`, `marketing` and `everyday`:
- `"grades": "all"` (the home card then shows "For everyone" instead of a class) and `"audience": ["teacher"]` for
  work tools used by adults, or `["teacher", "student"]` for tools anyone can use (verify.js allows only these two values).
- Pass `EDU.init({ ..., waKey: 'shell_wa_tool' })` so the header WhatsApp message says "a free tool" rather than
  "a learning app for school students".
- Same quality bar and the same privacy promise: files and data never leave the device (read files with
  `EDU.pickFile` / `FileReader`, never upload them). Use Indian context: ₹, GST, UPI, Indian names and businesses.
  The `intro` says what the tool does; the "How to use" tips give ideas for work instead of a classroom activity.

## Interaction test: tools/tests/<slug>.test.js
```js
module.exports = async ({ page, lang, expect, t, log }) => { /* drive the UI with ids/CSS selectors, not text */ };
```
verify.js runs it in `en` and `hi`, with dialogs auto-accepted, a fake camera and mic, and an empty localStorage.
Test the core workflow with at least 3 meaningful assertions on results (computed values, items created, state
changes), not just "element exists". For apps that load a CDN library, wait for it with a generous timeout.

## Definition of done
`node tools/verify.js <slug>` (run from the project root) prints **PASS**. Then **look at the screenshots** in
`tools/shots/<slug>/` (en-desktop, en-desktop-full, hi-mobile, ta-mobile, bn-mobile, ur-mobile, en-dark-mobile,
en-after-test) with the Read tool and fix anything ugly, cramped, clipped, unreadable in dark mode, or broken in RTL.
