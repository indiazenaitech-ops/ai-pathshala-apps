/* AI Dictionary outside India (AGENTS.md "Outside India"): the examples from everyday life there (money, distances, spelling of the visitor's country) and three neutral terms in place of the
   three about Indian law and programmes, so it stays at 120. Texts of the page: APP_WORLD (strings.js, end). Loaded after data.js and content.js and before app.js.
   Another language abroad keeps its own explanations; only what speaks of Indian law comes in English there. No country's law is described here. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, US = R.tag === 'en-US';
  function is(list) { return (' ' + list + ' ').indexOf(' ' + R.c + ' ') >= 0; }
  /* an amount that sounds right in the country's money: usd = what it would be in dollars */
  function amt(v) { return EDU.cur + EDU.fmt(v); }
  function m(usd) { return amt(EDU.sample(usd * 20)); }
  var fare = Math.max(5, Math.round(EDU.sample(400) / 5) * 5);
  var plate = US ? 'license plate' : R.c === 'CA' ? 'licence plate' : 'number plate', garage = is('US CA PH') ? 'parking garage' : 'car park';
  var turn = R.c === 'US' ? 'turn right in 500 feet' : R.c === 'GB' ? 'turn right in 300 yards' : 'turn right in 500 metres', driven = is('US GB') ? 'miles driven' : 'kilometres driven';

  /* id: what is different there (s short, l long, e example; everything else as in content.js) */
  var T = {
    'ai': { e: 'When a map app says that your drive home will take 25 minutes in this traffic, that is AI using data from thousands of phones.' },
    'algorithm': { l: 'Just as a recipe tells you how to bake a cake, an algorithm tells a computer exactly what to do and in which order. AI systems use algorithms to learn from data and make predictions.' },
    'dataset': { e: 'A spreadsheet of 5,000 homes with the town, the size in ' + (is('US GB CA') ? 'square feet' : 'square metres') + ' and the price in ' + EDU.cur.trim() + ' is a dataset for predicting what a home is worth.' },
    'big-data': { e: 'A card company checks a stream of payments from all over the world for fraud, each one in a blink. No spreadsheet can do that: it is a big-data problem.' },
    'automation': { e: (R.c === 'GB' ? 'A cash machine' : 'An ATM') + ' giving out money, a ticket machine at the station and a chat window that answers "Where is my order?" are all automation.' },
    'robotics': { e: 'Robotic arms weld cars in a factory, and a robot vacuum makes a map of your home to clean it.' },
    'computer-vision': { e: 'A camera that reads your ' + plate + ' at the entrance of a ' + garage + ', or an app that names a garden pest from a photo.' },
    'nlp': { e: 'A translation app turning a Japanese news article into English, or a help desk chatbot that understands "wheres my parcel, its been 2 weeks".' },
    'speech-recognition': { e: 'Dictating a message instead of typing it, or telling your phone "wake me at seven".' },
    'text-to-speech': { e: 'The voice in a map app saying "' + turn + '", or a screen reader reading a PDF to somebody who cannot see it.' },
    'ocr': { l: 'OCR finds lines and letters in an image and recognises each character. Modern OCR uses deep learning and handles many scripts, from Latin letters to Arabic and Chinese.', e: 'Taking a photo of a receipt and getting the amounts as text, or copying a long Wi-Fi password from a picture.' },
    'face-recognition': { e: 'Unlocking your phone with your face, or a gate at the airport that compares your face with the photo in your passport.' },
    'chatbot': { e: 'ChatGPT, Claude or Gemini, or the chat window of an online shop that tells you where your parcel is.' },
    'virtual-assistant': { e: 'Saying "Alexa, play some jazz", or asking your phone to remind you of tomorrow\'s exam.' },
    'recommendation-system': { e: 'YouTube suggesting the next video, an online shop showing "customers also bought", or Spotify\'s weekly playlist.' },
    'api': { e: 'A small travel app translates menus by calling a translation API instead of training its own model.' },
    'cloud-computing': { e: 'Your phone\'s photos saved in an online account, or a chatbot that answers from a data centre far away while you type at home.' },
    'gpu': { e: 'A gaming laptop\'s GPU can train a small image model; the biggest models need thousands of GPUs in a data centre.' },
    'edge-ai': { e: 'Your phone camera blurring the background in portrait mode, or the keyboard suggesting the next word without internet.' },
    'agi': { e: 'A chess program that cannot read a bus timetable is narrow AI. An AGI could learn chess, drive a taxi and teach maths.' },
    'turing-test': { e: 'If you chat with the help desk of a shop for ten minutes and cannot tell whether it is a person or a bot, the bot has passed a kind of Turing test.' },
    'open-source': { e: 'A university can download an open model, run it on its own computers and change it for its own research.' },
    'machine-learning': { e: 'A phone keyboard that notices how often you write "see you on Friday" and offers "Friday" as soon as you type "see you on".' },
    'supervised-learning': { e: 'Showing a model 10,000 X-rays marked "broken" or "not broken", so that it learns to point out fractures in new ones.' },
    'unsupervised-learning': { e: 'A grocery app finds groups among its customers: "one big order a week", "milk and bread every day" and "only before holidays". Nobody described these groups beforehand.' },
    'reinforcement-learning': { e: 'A program learning to play chess by playing millions of games against itself and keeping the moves that led to wins.' },
    'training-data': { e: 'A speech model trained only on voices from the capital may struggle with other accents; adding recordings from the rest of the country helps.' },
    'features': { e: 'To predict a used car\'s price, the features could be its age, the ' + driven + ', the brand and the town.' },
    'label': { e: 'In a photo dataset each image is labelled "fox", "dog" or "wolf" so the model learns to tell them apart.' },
    'regression': { s: 'Predicting a number, such as a price, a temperature or a test score.', e: 'Predicting the rent of ' + (is('US CA PH') ? 'an apartment' : 'a flat') + ' from its size, its floor and the part of town.' },
    'deep-learning': { e: 'The model behind ChatGPT, the one that writes live subtitles and the one that helps doctors look at scans are all deep learning.' },
    'loss-function': { e: 'If the model predicts a taxi fare of ' + amt(fare * 0.8) + ' and the real fare was ' + amt(fare) + ', the ' + amt(fare * 0.2) + ' error feeds into the loss.' },
    'gradient-descent': { e: 'Each training step slightly changes millions of weights, so that the next prediction of a house price is a little closer to reality.' },
    'backpropagation': { e: 'Like a coach who traces a lost match back to the defence, then to training, then to the warm-up, and corrects each part a little.' },
    'overfitting': { e: 'A student who learns last year\'s exam by heart does badly as soon as the questions change.' },
    'underfitting': { e: 'Predicting rain from only the day of the week: the model is too simple to find anything useful.' },
    'confusion-matrix': { e: 'Of 100 X-rays with a fracture the model caught 90 (true positives) and missed 10 (false negatives); it also wrongly flagged 5 healthy people (false positives).' },
    'decision-tree': { e: '"Is the income above ' + m(40000) + ' a year? → Is the loan under ' + m(5000) + '? → Approve": a bank\'s loan rule as a tree.' },
    'cnn': { e: 'The model that reads a ' + plate + ' in a photo or finds the ball in the video of a match can be a CNN.' },
    'transfer-learning': { e: 'Taking an image model trained on millions of general photos and retraining its last layer with 500 photos to recognise the birds in your garden.' },
    'benchmark': { e: 'Comparing two speech models on the same 1,000 recordings to see which makes fewer mistakes.' },
    'data-cleaning': { l: 'Real data is messy: typos, blank cells, "NYC" and "New York" for the same city. Cleaning often takes more time than building the model.', e: 'In a list of orders, changing "5 Jan", "January 5th" and "2026-01-05" to one format before counting anything.' },
    'data-labelling': { l: 'Labelling can mean drawing boxes around objects, tagging emotions in text or transcribing speech. A great deal of modern AI rests on this patient work.', e: 'People drawing boxes around pedestrians in street photos, so that self-driving software learns to see them.' },
    'sentiment-analysis': { e: 'A phone maker running thousands of reviews like "great camera, the battery is a joke" through a model to see how happy buyers are.' },
    'generative-ai': { e: 'Typing "a poster for our summer fair in the style of an old travel advert" and getting a ready design in seconds.' },
    'llm': { e: 'GPT, Gemini, Claude, Llama and Mistral are families of LLMs.' },
    'transformer': { e: 'In "The cake that Emma baked was sweet", a transformer links "sweet" to "cake", not to "Emma".' },
    'attention': { e: 'When you ask "What was the total?" about a long bill, the model attends to the line with "Total: ' + m(84) + '".' },
    'token': { l: 'Text is split into tokens before the model sees it. English averages about 4 characters per token; many other languages need more tokens per word, which affects cost and speed.', e: 'A short word like "cat" is often a single token, while "unbelievable" may be split into two or three.' },
    'context-window': { e: 'Pasting a 40-page chapter and asking for a summary works only if it fits in the model\'s context window.' },
    'prompt': { e: '"Explain photosynthesis to a 12-year-old with one example from a garden" is a better prompt than "photosynthesis".' },
    'prompt-engineering': { e: 'A teacher asking for "10 multiple-choice questions on fractions for 11-year-olds, with an answer key, in a table" instead of "make a quiz".' },
    'system-prompt': { e: 'A maths tutor bot has a system prompt like "Only answer maths questions, never give the final answer directly, use short sentences".' },
    'chain-of-thought': { e: 'Instead of "What is 15% of ' + m(248) + '?", ask "Solve step by step: what is 15% of ' + m(248) + '?" and the model writes the steps first.' },
    'hallucination': { e: 'A chatbot inventing a court case that never happened, complete with a date and a case number.' },
    'embedding': { e: 'With embeddings, a search for "cheap laptop" also finds posts saying "budget notebook", because the meanings are close.' },
    'vector-database': { e: 'A university stores all its notices as embeddings, so students can ask "when do I have to pay?" and get the page about fees.' },
    'rag': { e: 'A hospital chatbot that looks up the current treatment guidelines before answering a doctor\'s question.' },
    'fine-tuning': { l: 'Fine-tuning changes the model\'s weights slightly. It is far cheaper than training from scratch and is how general models become specialists for law, medicine or one company\'s style.', e: 'Fine-tuning a general LLM on 50,000 court decisions to make an assistant for legal research.' },
    'open-weights': { e: 'Llama, Mistral and Gemma models can be downloaded and run on a university\'s own server.' },
    'slm': { e: 'A grammar helper that runs entirely on an ordinary phone, without sending your text to the internet.' },
    'multimodal': { e: 'Taking a photo of a maths problem in a notebook and asking the model to explain the solution aloud.' },
    'diffusion-model': { e: 'Typing "a lighthouse in a storm, painted like an old postcard" and watching an image appear out of a cloud of static.' },
    'text-to-image': { e: 'The owner of a small bakery making a poster for the summer sale by describing it in words.' },
    'video-generation': { l: 'Tools like Veo and Kling can produce realistic clips with motion and sound. This is powerful for creators and also the source of many deepfakes.', e: 'A YouTube creator turning a script about the Vikings into an animated video without a camera or actors.' },
    'ai-agent': { e: '"Find three flights for next Friday under ' + m(180) + ' and write a message to my parents with the options", done from start to end.' },
    'tool-use': { e: 'A chatbot calling a weather service when you ask "Do I need an umbrella tomorrow?" instead of guessing.' },
    'mcp': { e: 'A school connects its timetable system through MCP, so any AI assistant can answer "Which room is the physics lesson in right now?"' },
    'knowledge-cutoff': { e: 'Asking a chatbot who won the cup final last week may get an old or made-up answer, because the match was played after its cutoff.' },
    'fairness': { s: 'Making sure AI decisions do not unjustly favour or harm people because of gender, skin colour, religion, origin or language.', e: 'Checking that a program that sorts job applications treats equally good people alike, whatever their name, age or address.' },
    'ai-scam': { e: 'A call in your daughter\'s voice, "' + (is('US CA PH') ? 'Mom' : 'Mum') + ', I had an accident, please send ' + m(2000) + ' now", that is really a scammer.' },
    'misinformation': { e: 'An AI-made photo of a famous bridge under water, shared thousands of times during a storm, although the river never came that high.' },
    'explainability': { e: 'A loan app telling somebody "rejected because two payments were late", not just "rejected".' },
    'human-in-the-loop': { l: 'AI drafts, a human decides. This catches errors and keeps responsibility with people. It matters most where a mistake does real harm, as in medicine, hiring or the courts.' },
    'ai-label': { l: 'Labels help people spot synthetic content. Some platforms show a tag, and tools like SynthID and C2PA add hidden marks that a program can read. A missing label proves nothing.', e: 'The "AI-generated" tag under a video, or the small watermark in the corner of an AI image.', law: 1 },
    'ai-literacy': { l: 'Like reading and writing, AI literacy is now a basic skill at school and at work. It includes prompting, checking facts and understanding bias and privacy.' },
    'data-scientist': { l: 'They mix statistics, programming (usually Python) and knowledge of the field they work in. A large part of the day goes into finding and cleaning the data.', e: 'A data scientist at a food delivery company working out why orders drop on Tuesday evenings.' },
    'ml-engineer': { e: 'Making sure a bank\'s fraud model answers in under 100 milliseconds for every card payment, day and night.' },
    'prompt-engineer': { e: 'A copywriter who drafts 10 product descriptions an hour with AI and then corrects the facts and the tone.' },
    'data-annotator': { l: 'These jobs range from drawing boxes on images to reviewing chatbot replies in many languages. They are a real entry point into AI work, but pay and conditions vary.', e: 'A biology graduate who checks a chatbot\'s answers about plants, 200 answers a day.' },
    'python': { l: 'Libraries like NumPy, pandas, scikit-learn, PyTorch and TensorFlow make Python the standard tool for ML. It is free, and many schools teach it as a first language for coding.', e: 'Five lines of Python can read a table of test scores and draw a bar chart of the averages.' },
    'no-code-ai': { e: 'A shop owner connecting the contact form to an AI tool, so that customers get a first answer at once, without hiring a developer.' },
    'copilot': { e: 'Gmail suggesting a reply, Excel writing a formula from "total sales by month", or GitHub Copilot completing code.' },
    'vibe-coding': { e: 'A 15-year-old describing "a quiz app for Spanish vocabulary with a timer" and getting a working web page from an AI tool.' }
  };
  /* three neutral terms: old id, new term, texts */
  var NEW = [
    ['dpdp-act', { id: 'ai-law', topic: 'safety', term: 'AI Law (AI Regulation)', related: ['privacy', 'consent', 'ai-ethics', 'copyright'] },
      ['', 'The rules that say what companies, public offices and people may do with AI and with other people\'s data.', 'Some countries write laws especially for AI; in many cases existing laws on privacy, copyright, safety and equal treatment apply as well. The rules differ from place to place and change often, so check the official page of your own government.', 'Before a company lets software choose between job applicants, it finds out which rules apply where it works.']],
    ['bhashini', { id: 'machine-translation', topic: 'basics', term: 'Machine Translation', related: ['nlp', 'transformer', 'speech-recognition', 'text-to-speech'] },
      ['', 'A computer translating text or speech from one language into another.', 'Early systems replaced words by fixed rules. Today neural networks learn from millions of translated sentences, so whole sentences sound natural. Jokes, names and contracts still need somebody who knows both languages.', 'Pointing your phone at a menu on a trip abroad and reading it in your own language.']],
    ['indiaai-mission', { id: 'ai-policy', topic: 'careers', term: 'AI Policy (at work or school)', related: ['ai-literacy', 'privacy', 'copilot', 'human-in-the-loop'] },
      ['', 'The written rules of a company or school on how its people may use AI tools.', 'A good one is short: which tools are allowed, what must never be typed into them (customer data, passwords, secrets), when to say that AI helped, and who checks the result.', 'An office allows AI for first drafts, but no customer names may go into the tool, and a person reads everything before it is sent.']]
  ];
  var INSTEAD = { 'speech-recognition': { bhashini: 'machine-translation' }, 'text-to-speech': { bhashini: 'machine-translation' }, 'gpu': { 'indiaai-mission': 'inference' }, '': { 'dpdp-act': 'ai-law' } };

  /* the United States and the countries that spell like it */
  var SPELL = [[/labelling/g, 'labeling'], [/Labelling/g, 'Labeling'], [/labelled/g, 'labeled'], [/([a-z])ognis(e|ing)/g, '$1ogniz$2'], [/([Oo])rganis/g, '$1rganiz'], [/([Ss])ummaris/g, '$1ummariz'], [/([Mm])emoris/g, '$1emoriz'], [/nalys(e[sd]?|ing)\b/g, 'nalyz$1'],
    [/([Cc])olour/g, '$1olor'], [/([Ff])avour/g, '$1avor'], [/([Bb])ehaviour/g, '$1ehavior'], [/([Cc])entre/g, '$1enter'], [/\bmetres/g, 'meters'], [/kilometres/g, 'kilometers'], [/licence/g, 'license'], [/([Pp])ractis/g, '$1ractic'], [/([Dd])efence/g, '$1efense'], [/\bmaths\b/g, 'math'],
    [/\bMaths\b/g, 'Math'], [/a match\b/g, 'a game'], [/lost match/g, 'lost game'], [/the match\b/g, 'the game'], [/cup final/g, 'championship'], [/advert\b/g, 'ad'], [/parcel/g, 'package'], [/timetable/g, 'schedule'], [/exam marks/g, 'exam scores'], [/shower tap\b/g, 'shower faucet'], [/([Pp])rogramme\b/g, '$1rogram']];
  function own(s) { if (US) SPELL.forEach(function (r) { s = s.replace(r[0], r[1]); }); return s; }

  var C = window.APP_CONTENT, en = C.en.terms, D = window.AID_TERMS;
  Object.keys(T).forEach(function (id) {
    var a = en[id], d = T[id]; en[id] = [a[0], d.s || a[1], d.l || a[2], d.e || a[3]];
    if (d.law) Object.keys(C).forEach(function (L) { if (L !== 'en') C[L].terms[id] = [C[L].terms[id][0], C[L].terms[id][1], en[id][2], en[id][3]]; });
  });
  NEW.forEach(function (n) {
    for (var i = 0; i < D.length; i++) if (D[i].id === n[0]) D[i] = n[1];
    en[n[1].id] = n[2];
    Object.keys(C).forEach(function (L) { delete C[L].terms[n[0]]; });
  });
  D.forEach(function (x) {
    x.related = x.related.map(function (r) { return (INSTEAD[x.id] || {})[r] || INSTEAD[''][r] || r; });
    x.term = own(x.term);
  });
  Object.keys(en).forEach(function (id) { en[id] = en[id].map(own); });
  C.en.tips = [
    'Open it and read the term of the day: one new AI word a day takes a minute.',
    'Search with a word or just its first letters: "tok" finds Token. Use the topics and the row from A to Z to browse.',
    'Tap "Read aloud" to hear a term, and send a word with its meaning to a friend or a colleague.',
    'Flashcards: think of the meaning, flip the card, then mark "I knew it". Your count of known words is saved on this device.',
    'Quiz: 10 questions, four options, keys 1 to 4 and Enter. Try "Term → meaning" once you know the words well.',
    'In class: every Monday one student explains a term with an example of their own, and on Friday everybody plays the quiz on that topic. Print the glossary for the wall or for revision.',
    'At work: print the topics "Basics" and "Safety & ethics" before a training session, so that everybody means the same thing by the same word.'
  ].map(function (s) { return US ? s.replace('for revision', 'for review') : s; });
  window.AID_WORLD = true;
})();
