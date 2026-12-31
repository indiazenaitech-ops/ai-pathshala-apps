/* The written pages of the world version at its own address: privacy, terms, about and contact. Plain English. {name}, {full}, {host}, {n}, {mail} are filled in by tools/build_world_site.js.
   Every sentence here must be true for every tool on that site: a tool that begins to send something needs a line here first. Not looked at by a lawyer yet. */
'use strict';
const DATE = '31 December 2026';
module.exports = {
  privacy: { title: 'Privacy', desc: 'What {name} knows about you: nothing you type or open leaves your device. No accounts, no ads, no cookies, no analytics.', body: `
<p class="muted">Last changed: ${DATE}</p>
<h2>In short</h2>
<ul><li>There is no account and no sign-up. We do not ask for your name, email or phone number.</li>
<li>What you type, open, draw or record in a tool stays on your device. We have no server that receives it.</li>
<li>No ads, no analytics, no visitor counter, no tracking, no cookies.</li></ul>
<h2>What stays in your browser</h2>
<p>The site keeps some things in the storage of your own browser, so that a tool works the way you left it: the country and the paper size you chose, light or dark, the tools you marked, and the work you saved. We cannot see any of it. To remove it, use the Reset button of a tool, or clear the data of this site in your browser.</p>
<p>A copy of the pages you opened may also be kept there, so that they work without internet.</p>
<h2>Camera, microphone and location</h2>
<p>A few tools use the camera or the microphone, and so does the start page when you touch its microphone button. Your browser asks for your permission first. Pictures and sound are worked on inside your device. No tool asks where you are; the site only looks at the time zone of your device's clock to suggest a country and a paper size, and that stays on the device too.</p>
<h2>Other services your browser talks to</h2>
<p>Like every website, some companies must know your internet address (IP address) and the kind of browser you use, or they could not send you anything. We get none of this from them.</p>
<ul><li><strong>GitHub Pages</strong> (GitHub, Inc., USA) stores this site and sends you its pages. GitHub keeps the IP addresses of visitors for security. <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a></li>
<li><strong>jsDelivr</strong> sends free code libraries to some tools, for example for PDF files. <a href="https://www.jsdelivr.com/terms/privacy-policy">jsDelivr's privacy policy</a></li>
<li><strong>Bunny Fonts</strong> (bunny.net, EU) sends the letters (fonts) of the start page and of some tools that make pictures or print. <a href="https://bunny.net/privacy">bunny.net's privacy policy</a></li>
<li><strong>Hugging Face</strong> sends the AI model to the tools that use one, such as the background remover. The model comes to you; your photo or text does not go there. <a href="https://huggingface.co/privacy">Hugging Face's privacy policy</a></li>
<li><strong>Google</strong> (tfhub.dev, Kaggle) sends the AI model to one tool, Teachable Machine. The pictures you show it stay on your device. <a href="https://policies.google.com/privacy">Google's privacy policy</a></li></ul>
<p>The start page uses only GitHub Pages and Bunny Fonts. The others are used only by the tools that need them, when you open or start such a tool.</p>
<p>Speaking and listening: when the start page or a tool turns speech into text or reads a text aloud, it may use the service built into your browser. Some browsers, such as Chrome, send the sound or the text to their maker for that. That is the browser's own service; we never receive it.</p>
<p>Links to other websites, such as WhatsApp or YouTube, take you there only when you press them. Their own rules apply.</p>
<h2>Children</h2>
<p>Children may use the site. It asks no visitor for personal details, shows no ads and has no chat with strangers. A game's score or a name typed in a game stays on the device.</p>
<h2>If you write to us</h2>
<p>Then we have your email address and what you wrote. We use it only to answer you, and delete it when you ask us to.</p>
<h2>Your rights</h2>
<p>In many countries, among them those of the European Union and the United Kingdom, you may ask what somebody knows about you and have it corrected or deleted, and you may complain to the data protection office of your country. We keep nothing about visitors, so the only thing we could have is an email you sent us. Ask us at any time.</p>
<h2>Who we are</h2>
<p>{name} is made by the team of AI Pathshala, a free project from India (<a href="https://apnipathshala.ai/">apnipathshala.ai</a>). Write to <span data-mail></span>.</p>
<h2>Changes</h2>
<p>If this page changes, the date at the top changes too. Should the site ever show ads or use a service that learns something about visitors, this page will say so before it starts.</p>` },
  terms: { title: 'Terms of use', desc: 'The rules for using {name}: free for everyone, given as it is, without a guarantee.', body: `
<p class="muted">Last changed: ${DATE}</p>
<h2>Free for everyone</h2>
<p>All tools are free to use today, for private use and for work, with no ads and nothing to buy. We may change, add or remove a tool at any time.</p>
<p>Running and growing the site may need money one day. We may then add ads, sponsors, a way to donate or something paid. If we do, this page will say so before it starts.</p>
<h2>What you make is yours</h2>
<p>We claim nothing you make with a tool. It is only on your device, so keep a copy of what matters to you. You are responsible for what you make and share: do not use other people's work, names, photos or data without the right to do so.</p>
<h2>Please check important things yourself</h2>
<p>We test the tools, but mistakes can happen. The calculators give estimates, the letters and papers are general examples, and AI tools can be wrong. They are no advice on law, tax, money or health. Before you sign, pay or hand something in, check it with someone who knows the rules where you live.</p>
<h2>No guarantee</h2>
<p>The tools are given as they are, without a promise that they always work or fit your purpose. As far as the law allows, we are not responsible for a loss that comes from using them.</p>
<h2>Fair use</h2>
<p>Do not use the tools for anything illegal, and do not try to break or overload the site.</p>
<h2>Open source</h2>
<p>The code is open under the MIT licence: <a href="https://github.com/indiazenaitech-ops/ai-pathshala-apps">see it on GitHub</a>. Libraries and pictures by others keep their own licences.</p>
<h2>Law</h2>
<p>The project is run from India and Indian law applies to these terms. This takes away none of the rights that the law of the country you live in gives you as a consumer.</p>
<h2>Questions</h2>
<p>Write to <span data-mail></span>.</p>` },
  about: { title: 'About and contact', desc: '{full}: the complete toolbox, {n} free tools without sign-up or ads. Who makes it, and how to reach us.', body: `
<p><strong>{full}</strong> is the complete toolbox: {n} small tools that open in the browser, for papers and pictures, for maths and money, for learning, teaching and playing. You need no account, you see no ads, and your files stay on your own device.</p>
<h2>Who makes it</h2>
<p>It is made by the team of <a href="https://apnipathshala.ai/">AI Pathshala</a>, a free project from India. "Pathshala" means school. The Indian site has more tools, made for rules and papers of India, in 12 Indian languages including English. This one has the tools that work anywhere, with the money and dates of your country.</p>
<h2>Why it is free</h2>
<p>Because it should help people. Today there are no paid plans, no ads, no paid links and no donations. If the site grows it may need money to keep going, and we may then look for ways to pay for it. We will say so openly on the <a href="../terms/">terms page</a> before anything changes.</p>
<h2>Write to us</h2>
<p>Something is wrong, a tool is missing, a word sounds odd in your country? Tell us, that helps most: <span data-mail></span></p>` }
};
