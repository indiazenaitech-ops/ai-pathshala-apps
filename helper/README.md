# The AI helper of the talk-only screen

When the site itself has no answer, the talk-only screen (`/#voice`) can ask Claude, Anthropic's AI: it first asks the person aloud, and only a clear "yes" sends the
words of that one question (never the voice, no name). This folder is the small server in between, a Cloudflare Worker. It is **switched off** until the steps below are
done: `HELPER` in `ai/js/send.js` is empty, so nobody is asked and nothing is sent. The website never contains the key.

| File | What it does |
|---|---|
| `worker.js` | checks who asks, limits, the instructions for Claude (short, simple, suitable for children), the answer |
| `wrangler.toml` | settings: on/off, model, which website may ask, questions per minute, no logs |
| `check.mjs` | tests with a stand-in for Claude: `cd helper && npm install && npm run check` |

## Switching it on (the owner; about 15 minutes)

1. **Credits.** claude.ai → Settings → Billing → API credits: connect a Claude Console organisation and claim the monthly credits of the plan. When they are used up the helper stops and the site goes on without it (do not switch on automatic buying).
2. **A key only for this.** Claude Console → create a workspace "AI Pathshala helper", give it a monthly spending limit, and create a key inside it. Never put the key in a chat, a file or this repo.
3. **The server.** In a terminal in this folder: `npm install`, then `npx wrangler deploy` (it opens Cloudflare to sign in), then `npx wrangler secret put ANTHROPIC_API_KEY` and paste the key there.
   Wrangler prints the address, like `https://ai-pathshala-helper.<name>.workers.dev`. Check in its output that both rate limits (`PER_VISITOR`, `ALL`) are listed.
4. **The website.** Put that address into `HELPER` in `ai/js/send.js`, run `node tools/tests/_ai_send.check.js`, publish, and ask three questions on `https://apnipathshala.ai/#voice`.
5. Before that, look at real answers once: with the key set for that one command, `node check.mjs --real` asks one question in each of the 12 languages. Somebody who speaks the language should read them.

**Switching it off:** set `HELPER` to `''` and publish; at once: `ON = "0"` in `wrangler.toml` and `npx wrangler deploy`, or delete the key in the Console.

**Model and cost** (`MODEL` in `wrangler.toml`): `claude-opus-5-6` ($4 / $20 for a million tokens in / out) or `claude-haiku-5-5` ($0.10 / $0.50), prices of December 2026. A question is about 900 tokens in and 250 out (estimate): roughly
$0.009 or $0.0002. Opus 5.6 needs Anthropic's 30-day data retention, so an organisation with "zero data retention" cannot use it.

**Children use this site.** Anthropic allows that when the page says an AI answers, the answers are filtered, the use is watched and children's privacy laws are kept
(support.claude.com, "Responsible use of Anthropic's models: guidelines for organizations serving minors"). The voice says it at the first answer of each visit, the instructions and the form of the answer keep it simple, and the
privacy page (`#asks`) tells people. Look at the usage page in the Console now and then: it shows numbers, not words.
