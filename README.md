# AI Pathshala: free web tools for everyone, in 12 Indian languages

**Open the library:** https://apnipathshala.ai
**Browse by topic:** https://apnipathshala.ai/free/all-tools/ (PDF tools, photo tools, calculators, document makers, AI labs, games ...)
**For principals and teachers:** https://apnipathshala.ai/schools.html (one-day roll-out plan, CBSE AI 417/843, CS and IP chapter list, FAQ, email updates about new apps)

A free library of web tools for students, teachers, offices, shops, creators and families: PDF and photo tools,
calculators, resume and letter makers, quizzes and classroom tools, and hands-on labs for AI, maths, science and coding.
The library comes from the YouTube channel
[AI की पाठशाला](https://www.youtube.com/@Apni_Pathshala_AI) ([subscribe](https://www.youtube.com/@Apni_Pathshala_AI?sub_confirmation=1)).

- **Free forever.** No sign-up for students, no ads, no tracking, no fees. Teachers can optionally sign in with Google
  to host the online Live Class Quiz.
- **12 languages.** English, हिन्दी, বাংলা, मराठी, ગુજરાતી, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം and اردو.
- **Runs anywhere.** Smartboards, laptops and low-cost Android phones, in any modern browser.
- **Private.** Every app except the Live Class Quiz runs on the device, and whatever students type stays there.
  The optional Live Class Quiz runs online (Google Firebase, Mumbai region): students join with a code and a
  nickname only, and their nicknames and answers are deleted after 30 days, when the teacher deletes the session, or
  when they tap "Remove me". Details: [privacy policy](https://apnipathshala.ai/legal/privacy.html).
- **Stay updated (optional, adults only).** The home, schools and business pages have a short form to join our email
  list: new free apps, Hindi AI video lessons, and what schools and organisations would like next. Nothing is sent until
  you tick the consent box; you can unsubscribe at any time ([how we use it](https://apnipathshala.ai/legal/privacy.html#updates)).
- **Works offline.** An app keeps working without internet once it has been opened. A school with no internet can
  [download all apps as a ZIP](https://github.com/indiazenaitech-ops/ai-pathshala-apps/archive/refs/heads/main.zip)
  (or the green **Code** button → *Download ZIP*), unzip it and open `index.html`.
  A few apps (Python, SQL, image AI) need internet the first time to load their engine. The Live Class Quiz needs
  internet while it runs.
- **Easy to share.** Every app has a WhatsApp button in its header that sends the app's public link.

See [APPS.md](APPS.md) for the full list of apps.

## For developers
Each app lives in `apps/<slug>/` as plain HTML, CSS and JS. There's no build step.
The shared runtime (`shared/edu.js`) provides the i18n, the page shell and helper functions, and
`shared/edu.css` provides the design system. See [AGENTS.md](AGENTS.md) for the contract every app follows.

```bash
cd tools && npm install            # playwright-core (uses your installed Chrome; on Linux/cloud see CLAUDE.md)
node tools/verify.js <slug>        # static + 12-language + interaction + offline checks
node tools/verify.js home          # the library home page
node tools/verify_pages.js schools # also: business, about, contact (same checks)
node tools/tests/_signup.check.js  # the "Stay updated" form on home, schools and business (Demo mode, 12 languages)
node tools/build_all.js            # regenerate everything: catalog, topic pages (free/), share tags, language pages, sitemap
node tools/tests/_hubs.check.js    # the home page's navigation and the topic pages
node tools/seo_audit.js            # what search engines see on every page (titles, links, hreflang, sitemap)
```

### Site settings, sharing and SEO
- **One config place:** `EDU.SITE` in `shared/edu.js` holds the public URL (`https://apnipathshala.ai/`), YouTube and
  subscribe links, the repository / ZIP links and the contact address (`CONTACT_EMAIL`, joined at run time so it is
  never plain text in a page).
- **Share buttons:** the shell adds a WhatsApp link to every header (`EDU.shareUrl()` always gives the public
  `https://apnipathshala.ai/...` address, also from a downloaded ZIP). Pages can pass `EDU.init({ waKey })` for their
  own message. The shell's own strings use the `shell_` prefix (`shell_wa`, `shell_wa_msg`, `shell_schools`); apps
  should not define keys with that prefix. The footer of every page links to `schools.html`.
- **Search engines:** `robots.txt`, `sitemap.xml` (generated), canonical URLs, hreflang for the 12 languages, Open
  Graph/Twitter tags and JSON-LD (home: Organization + WebSite with its search + the list of topic pages; topic pages:
  CollectionPage + ItemList + BreadcrumbList; apps: WebApplication + BreadcrumbList). The home page's blocks are
  generated between the `build:home-...` markers in `library.html`; `node tools/seo_audit.js` checks all of it.
- **AI assistant:** the home page in English and Hindi, a talking page with 3D cards that finds the right tool. Built by `tools/build_ai.js`;
  see "AI assistant page" in `CLAUDE.md`.
- **Navigation:** the home page shows tiles, not a list. Which tools a topic page (`free/<id>/`) shows is set in
  `tools/hubs.js`; the pages are written by `tools/build_hubs.js` in all 12 languages.
- **Social images:** `node tools/make_og.js` renders `shared/img/og-home.png` and `og-schools.png` (1200x630, under
  300 KB for WhatsApp). `--apps` also renders `shared/img/og/<slug>.png` per app.
- **Per-app share tags:** `node tools/inject_og.js` (dry run) / `--write` adds or refreshes a canonical + Open Graph
  block in each `apps/<slug>/index.html` from its `meta.json`. It edits app files, so run it only when no app is being
  edited, then re-run `node tools/verify.js <slug> --quick` for those apps.
- **"Stay updated" form:** `shared/signup.js` + `shared/signup-strings.js` (12 languages) mount into
  `<section id="updates" data-signup="home|schools|business">` and call `EDUCloud.registerInterest()` (shared/cloud.js):
  one create-only write to the Firestore collection `interest` (rules in `firebase/firestore.rules`), never read back.
  Local test servers stay in Demo mode (saved in the browser only); `file://` shows an email link instead.
- **No analytics, no tracking, no third-party cookies.** Keep it that way: the site is used by children.
- `tools/publish.sh` rebuilds the catalog and publishes verified apps plus the site files to GitHub Pages.

Code is released under the MIT License. Translations were drafted with AI help, so corrections from native
speakers are welcome. Please open an issue.
