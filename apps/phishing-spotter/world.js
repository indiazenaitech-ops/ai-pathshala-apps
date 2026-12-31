/* Spot the Scam outside India (AGENTS.md "Outside India"): window.SPOT_WORLD, only there. 24 other messages (16 scams, 8 real ones) in the visitor's money, words and clock; other help lines on the poster.
   Every firm is invented and every address ends in .example, which exists only for examples (RFC 2606); numbers are masked. Texts of the page: APP_WORLD (strings.js, end). Loaded after content.js and before app.js. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD;
  function is(list) { return (' ' + list + ' ').indexOf(' ' + R.c + ' ') >= 0; }
  /* another language abroad: the texts that are different there stay in English, the rest in that language */
  Object.keys(window.APP_STRINGS).forEach(function (L) { Object.keys(X).forEach(function (k) { window.APP_STRINGS[L][k] = X[k]; }); });

  /* an amount that sounds right in the country's money: usd = what it would be in dollars; cents: 1.95 instead of 2, where prices are written so (not in naira) */
  function m(usd, cents) {
    var n = EDU.sample(usd * 20), small = cents && R.d === 2 && n < 1000 && EDU.sample(1000) <= 1000;
    return EDU.cur + (small ? (n - 0.05).toLocaleString(EDU.tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : EDU.fmt(n));
  }
  function clock(h, min) { return new Date(2026, 0, 5, h, min).toLocaleTimeString(EDU.tag, { hour: 'numeric', minute: '2-digit' }).replace(/\u202f/g, ' '); }
  function num(end) { return '+' + R.tel + ' XXX XXX ' + end; }
  var FOREIGN = '+XXX XXX XXX 731';
  var mum = is('US CA PH') ? 'Mom' : 'Mum', flat = is('US CA PH') ? 'apartment' : 'flat', post = is('US CA PH AU NZ') ? 'mail' : 'post';
  /* where drivers pay tolls a text about a toll arrives, elsewhere one about parking */
  var toll = is('US CA AU NZ IE FR ES IT PT GR NO PL HR MX BR CL CO AR PH MY JP KR TW ZA');
  var bike = m(140), pay = m(2, 1);

  var LIST = [
    /* ---- scams ---- */
    ['card_used', 'sms', num('4821'), clock(10, 42), 1, 1, '', { ctx: 'A text arrives while you are at lunch.', who: 'Tallbrook Bank',
      text: 'Your card was just used for ' + m(429) + ' at an electronics shop. [[urgent|If this was not you, act now]]: [[link|tallbrook.card-check.example/stop]]\n[[threat|Otherwise your account will be locked.]]',
      why: 'The text is made to frighten you into tapping. The page behind the link looks like the bank and collects your password. The site is card-check.example, not Tallbrook Bank.',
      todo: 'Do not tap. Open your bank\'s app yourself, or call the number on the back of your card.' }],
    ['parcel_fee', 'sms', num('7305'), clock(9, 12), 1, 1, '', { ctx: 'You have ordered something online and are waiting for it.', who: 'Parcelwing',
      text: 'Your parcel is on hold: [[odd|the house number is missing]]. Confirm your address and [[money|pay ' + pay + ' for a new delivery]] [[urgent|within 12 hours]]: [[link|parcelwing.new-delivery.example/pay]]',
      why: 'The small fee is only the bait. The page wants the details of your card, and much more is taken later. Such texts go out to millions of numbers, and somebody is always waiting for a parcel.',
      todo: 'Look up the order in the app or on the website of the shop where you bought it. Delete the text.' }],
    ['toll', 'sms', FOREIGN, clock(18, 20), 1, 1, '', { ctx: 'You do not remember this at all.', who: toll ? 'Road Toll Office' : 'City Parking Office',
      text: toll ? 'FINAL NOTICE: you have an unpaid road toll of ' + m(6.4, 1) + '. [[urgent|Pay today]] to avoid [[threat|a late fee of ' + m(75) + ' and a block on your car]]: [[link|toll-office.pay-now.example/bill]]'
        : 'FINAL NOTICE: you have an unpaid parking charge of ' + m(18) + '. [[urgent|Pay today]] to avoid [[threat|a late fee of ' + m(75) + ' and a visit from the bailiff]]: [[link|city-parking.pay-now.example/bill]]',
      why: 'These texts are sent to everybody, even to people without a car. The amount is small so that you pay without thinking, and the number is from another country.',
      todo: toll ? 'If you did use a toll road, look on the toll company\'s own website, which you find on its letters or signs. Never use the link in the text.' : 'If you did park somewhere, look at the ticket or the letter and use the address printed there. Never use the link in the text.' }],
    ['safe_account', 'call', num('0000'), clock(14, 5), 1, 0, '', { ctx: 'The phone rings, and the screen shows the name of your bank.', who: 'Caller: "Tallbrook Bank, fraud team"',
      text: '"Somebody is taking money out of your account right now! [[urgent|Stay on the line.]] [[secret|Read me the 6-digit code that I have just sent you.]] Then [[money|move your savings to a safe account]] that I have opened for you. And [[alone|say nothing to the people at your branch]], one of them may be involved."',
      why: 'The name on the screen can be faked. The code opens your account, and the "safe account" belongs to the thief. A real bank does not ask you for either.',
      todo: 'Hang up. Take another phone or wait a few minutes, then call the number on the back of your card.' }],
    ['tax_refund', 'email', 'refund@tax-office.claim-back.example', clock(7, 48), 1, 1, '', { ctx: 'You find this email in the morning.', who: 'Tax Refund Office',
      text: '[[odd|Dear Customer,]]\nafter a new calculation [[prize|you get ' + m(468) + ' back]]. To receive it, [[secret|enter your card number and your password]] here: [[link|tax-office.claim-back.example]]\n[[urgent|After 48 hours the refund is lost.]]',
      why: 'Nobody needs your password to send you money. "Dear Customer" shows that they do not know who you are, and the site is claim-back.example.',
      todo: 'Do you really expect a refund? Then type the address of the tax office yourself, or call the number on an old letter.' }],
    ['easy_job', 'wa', FOREIGN, clock(11, 58), 1, 0, '', { ctx: 'You have never applied there.', who: 'Hannah, HR',
      text: 'Hello! I am Hannah from HR, we saw your profile. [[prize|Earn ' + m(180) + ' to ' + m(400) + ' a day on your phone]], 40 minutes, no experience. To unlock your first tasks [[money|you pay in ' + m(50) + ', you get it back with your wages]]. [[urgent|Only 4 places left today!]]',
      why: 'A job that you pay for is not a job. At first you even see small amounts come in, then each task needs a larger payment, and at the end everything is gone.',
      todo: 'Do not answer, block the number. Real employers have an interview and never want money from you.' }],
    ['ship', 'dm', '@daniel_at_sea_XX', clock(22, 47), 1, 0, '', { ctx: 'Your aunt has been writing with Daniel for six weeks. They have never met, and his camera is always broken.', who: 'Daniel, engineer on a ship',
      text: 'My love, I am finally coming home to you! But [[odd|the captain has locked away my bank card]] and I need ' + m(650) + ' for the flight. [[money|Please buy gift cards and send me the codes.]] [[alone|Do not tell your family yet]], they would only worry.',
      why: 'Weeks of kind words, and then a sudden problem that only her money can solve: that is always the pattern. A gift card code is like cash. Once it is sent, nobody can get it back.',
      todo: 'Send nothing. Talk to her without blaming her, search for his pictures online and report the profile.' }],
    ['buyer', 'wa', num('9067'), clock(19, 25), 1, 0, 'qr', { ctx: 'You are selling your old bicycle online for ' + bike + '.', who: 'Chris (buyer)',
      text: 'I\'ll take it, no need to talk about the price! I have already paid through the delivery company. [[recv|Scan the code and type in your card number to receive the ' + bike + ']]. [[urgent|The driver is on his way.]]',
      why: 'To receive money you never scan a code and never type in your card number. The code opens a copy of a payment page, and the money goes the other way.',
      todo: 'Keep to the marketplace\'s own chat and payment, or take cash when the bicycle is picked up.' }],
    ['streaming', 'email', 'billing@flickory.renew-account.example', clock(20, 5), 1, 1, '', { ctx: 'You do have an account with this film service.', who: 'Flickory',
      text: '[[odd|Dear member]],\nyour last payment did not work. [[threat|Your account and all your lists will be deleted]] [[urgent|in 24 hours]]. Update your card here: [[link|flickory.renew-account.example/card]]',
      why: 'The logo can be copied in a minute, the address cannot: the last part before the slash is renew-account.example, not flickory.example. And the service would write your name.',
      todo: 'Open the app of the service yourself. If something is wrong with a payment, you see it there.' }],
    ['hi_mum', 'wa', num('3380'), clock(16, 31), 1, 0, '', { ctx: 'A neighbour shows you this message. Her daughter lives in another city.', who: '',
      text: 'Hi ' + mum + ', [[odd|my phone fell into the water, this is my new number]]. I have to pay a bill [[urgent|today]] and cannot get into my bank. [[money|Can you send ' + m(780) + ' for me?]] You get it back on Friday. [[alone|Please don\'t call, the microphone is broken]] xx',
      why: 'The message names nobody, because it goes to thousands of people. "Don\'t call" is there for a reason: one call to the old number would end it.',
      todo: 'Call the daughter on the number you have always used. Until you have heard her voice, no money is sent.' }],
    ['code_friend', 'dm', '@leo_XXXX', clock(17, 40), 1, 0, '', { ctx: 'This comes from the account of your friend Leo. A text with a sign-in code has just arrived on your phone.', who: 'Leo',
      text: 'Hey, sorry! I gave them your number by mistake. [[secret|Can you send me the 6-digit code you just got?]] [[urgent|Quick, it only works for 5 minutes]] 🙏',
      why: 'The code opens YOUR account. Leo\'s account was taken over with the same trick, and somebody else is writing here.',
      todo: 'Never pass on a code, not even to a friend. Call Leo and tell him, so that he can get his account back.' }],
    ['popup', 'web', 'free-films.example', clock(21, 16), 1, 0, '', { ctx: 'You are looking for a film, and a window with a loud alarm suddenly covers the screen.', who: 'SECURITY WARNING',
      text: '[[threat|5 viruses found! Your photos will be deleted.]]\n[[urgent|Do not switch off your computer.]] Call Veltrona support now: ' + num('2270') + '\n[[remote|Our technician will connect to your computer]] and repair it for ' + m(199) + '.',
      why: 'A web page cannot look for viruses on your computer. Behind the number sits somebody who takes over your screen, opens your bank and sends the bill as well.',
      todo: 'Do not call. Close the browser; if that does not work, restart the computer. Nothing was found: it is only a picture.' }],
    ['invest', 'dm', '@coach_victor_XX', clock(12, 20), 1, 0, '', { ctx: 'Somebody has added you to a group with 214 members.', who: 'Victor · Wealth Circle',
      text: 'Our members [[prize|doubled their money in 14 days, guaranteed]]. Start with only ' + m(250) + '. [[money|Send it in crypto to this wallet]] and watch it grow in our app. [[urgent|The group closes tonight!]]',
      why: 'Nobody can guarantee a profit. The growing numbers in the app are made up. When you want your money back, there is suddenly a "fee", and after that, silence.',
      todo: 'Leave the group and report it. Before you ever invest, ask somebody who earns nothing from it.' }],
    ['prize', 'sms', FOREIGN, clock(13, 17), 1, 1, '', { ctx: 'You did not enter any contest.', who: 'Brightnook Winners',
      text: 'Congratulations! [[prize|You are one of 10 winners of a new Veltrona phone.]] [[money|Pay only ' + m(3, 1) + ' for shipping]]: [[link|brightnook.winner-gift.example]] [[urgent|5 minutes left]]',
      why: 'You cannot win a contest that you never entered. The phone does not exist; the page collects cards and starts a subscription.',
      todo: 'Delete it. A real prize never costs anything.' }],
    ['blackmail', 'dm', '@unknown_user_XXXX', clock(23, 8), 1, 0, '', { ctx: 'A stranger writes to a classmate of yours, who is frightened and shows it to you.', who: '',
      text: '[[threat|I have private pictures of you and a list of all your contacts.]] [[money|Send ' + m(300) + ' in gift cards]] [[urgent|by 10 tonight]]. [[alone|If you tell anybody, I post everything.]]',
      why: 'Fear and secrecy are the only weapons here. Often there are no pictures at all, and whoever pays is asked for more the next day.',
      todo: 'Do not pay and do not answer. Keep screenshots, block, and tell somebody you trust: a parent, a teacher, the police. It is not the victim\'s fault.' }],
    ['flat', 'email', 'landlord.simon@quickletter.example', clock(8, 33), 1, 0, '', { ctx: 'You are looking for ' + (flat === 'flat' ? 'a flat' : 'an apartment') + ' and have asked for a visit.', who: 'Simon',
      text: 'Thank you for your interest! [[prize|Two bright rooms in the middle of the city, only ' + m(480) + ' a month.]] [[odd|I work abroad and cannot show the ' + flat + ' to anybody.]] [[money|Send the first rent and a deposit]] and I send you the keys by ' + post + '. [[urgent|Two others want it too.]]',
      why: 'The pictures come from another advertisement, and the ' + flat + ' is not his. Cheap, far away and money first: these three together are always a trick.',
      todo: 'Never pay before you have stood in the rooms and signed. Report the advertisement to the website.' }],
    /* ---- real ones ---- */
    ['login_code', 'sms', is('US CA') ? 'XX-482' : 'BRIGHTNOOK', clock(17, 2), 0, 0, '', { ctx: 'You are signing in to the Brightnook shop at this very moment.', who: 'Brightnook',
      text: '[[ok|482913 is your sign-in code.]] It works for 10 minutes. [[ok|Do not give it to anybody]], we will never ask you for it.',
      why: 'You asked for this code yourself a moment ago. There is no link and no pressure, and the text tells you to keep the code to yourself.',
      todo: 'Type it only into the page that you opened yourself. If such a code comes when you are not signing in, tell nobody and change your password.' }],
    ['card_paid', 'sms', is('US CA') ? 'XX-731' : 'TALLBROOK', clock(9, 30), 0, 0, '', { ctx: 'You bought new headphones ten minutes ago.', who: 'Tallbrook Bank',
      text: m(42.5, 1) + ' paid with your card ending in 18 at Brightnook. [[ok|If it was you, there is nothing to do.]] If not, [[ok|call the number on the back of your card]].',
      why: 'It fits what you have just done, it has no link, and it sends you to a number that you already have. A real bank message does not need anything from you.',
      todo: 'Read such messages: they show you at once when somebody else uses your card.' }],
    ['parcel_day', 'sms', is('US CA') ? 'XX-905' : 'PARCELWING', clock(8, 15), 0, 0, '', { ctx: 'The shop told you yesterday that Parcelwing brings your parcel.', who: 'Parcelwing',
      text: 'Your parcel from Brightnook comes today between 2 and 4 pm. [[ok|Nothing to pay, nothing to do.]] Not at home? [[ok|The driver leaves it with a neighbour]] or tries again tomorrow.',
      why: 'You know the shop and the delivery company, and nobody wants money, an address or a password from you.',
      todo: 'Be at home, or ask a neighbour. A new text with a link and a "fee" would be a different sender.' }],
    ['school', 'email', 'office@hillroad-school.example', clock(8, 5), 0, 0, '', { ctx: 'From the school of your younger brother. The office always writes from this address.', who: 'Hill Road School',
      text: is('US CA PH') ? 'Dear parents,\nparent-teacher conferences are [[ok|this Thursday from 5 to 8 pm in the gym]]. The schedule hangs at the entrance and is in your child\'s folder. [[ok|You do not need to reply.]]\nThe school office'
        : 'Dear parents,\nparents\' evening is [[ok|this Thursday from 5 to 8 pm in the main hall]]. The list of times hangs at the entrance and is in your child\'s bag. [[ok|You do not need to reply.]]\nThe school office',
      why: 'The address is the usual one, everything can be checked at the school, and nobody asks for money, a click or a password.',
      todo: 'Put it into the calendar.' }],
    ['dentist', 'sms', num('4409'), clock(10, 0), 0, 0, '', { ctx: 'You have an appointment on Tuesday, and the number is saved in your phone.', who: 'Dr. Lind, dentist (saved contact)',
      text: 'A reminder: [[ok|your check-up is on Tuesday at 9:30.]] Can\'t come? Please call us, [[ok|you have our number]].',
      why: 'The appointment is real, the number was already in your phone, and there is no link and nothing to pay.',
      todo: 'If anything seems strange, call the number that you saved yourself.' }],
    ['power_bill', 'email', 'service@lumenfold.example', clock(10, 5), 0, 0, '', { ctx: 'Your electricity comes from Lumenfold.', who: 'Lumenfold Energy',
      text: 'Hello Emma Baker,\n[[ok|your bill for customer number ending in 2206 is ready]]: ' + m(86.4, 1) + '. It is paid from your account on the 28th, as always. [[ok|To see it, sign in on our website as usual]]; for your safety our bills come without links.',
      why: 'It uses the full name and part of the customer number, the address belongs to the company, the amount is the usual one, and there is no link and no hurry.',
      todo: 'Compare it with your last bill. If the amount looks wrong, use the phone number on an old bill.' }],
    ['dad', 'wa', num('1156'), clock(18, 46), 0, 0, '', { ctx: 'From the number that has been saved as "Dad" for years.', who: 'Dad',
      text: 'The meeting takes longer. [[ok|Start dinner without me]], I\'ll be home at 8. [[ok|The soup is in the blue pot]] 🙂',
      why: 'The number is the one you know, he knows your kitchen, and he wants nothing: no money, no code, no link.',
      todo: 'Enjoy your dinner. If "Dad" suddenly needed money, you would call him first.' }],
    ['new_login', 'email', 'security@brightnook.example', clock(9, 14), 0, 0, '', { ctx: 'You signed in on your new laptop five minutes ago.', who: 'Brightnook account',
      text: 'Hello Emma,\nthere was a new sign-in to your account from a laptop at ' + clock(9, 9) + '. [[ok|Was it you? Then you do not have to do anything.]] If not, [[ok|open our app or type in our address yourself]] and change your password.',
      why: 'It fits what you did, the address is the shop\'s own, and it sends you to the app instead of a link. Fake security mails always have a button to press.',
      todo: 'Do it exactly like this with every warning: open the app or the address yourself.' }]
  ];
  /* the words of North America, and the spelling of the United States and the countries that write like it */
  if (R.tag === 'en-US' || R.c === 'CA') LIST.forEach(function (a) { Object.keys(a[7]).forEach(function (k) {
    a[7][k] = a[7][k].replace(/\bparcel\b/g, 'package'); if (R.tag === 'en-US') a[7][k] = a[7][k].replace(/neighbour/g, 'neighbor');
  }); });
  var en = {};
  Object.keys(window.APP_CONTENT).forEach(function (L) { window.APP_CONTENT[L].msgs = en; });
  /* The address of who runs the place to report to, from its own pages, all opened on 31 December 2026 (consumer.ftc.gov, gov.uk/report-suspicious-emails-websites-phishing, nidirect.gov.uk/articles/reporting-scam, antifraudcentre-centreantifraude.ca, polizei.de and
     sperr-notruf.de, ncsc.govt.nz, scamshield.gov.sg). In any other country people write their own line. Look at them again when you change something here. */
  var REPORT = {
    US: [['Federal Trade Commission', 'ReportFraud.ftc.gov', 'https://reportfraud.ftc.gov/'], ['Scam text? Forward it to', '7726 (SPAM)']],
    GB: [['Report Fraud (England, Wales and Northern Ireland)', 'reportfraud.police.uk', 'https://www.reportfraud.police.uk/reporting-a-fraud'], ['Scotland: Police Scotland', 'scotland.police.uk', 'https://www.scotland.police.uk/contact-us/'], ['Scam text? Forward it to', '7726'], ['Scam email? Forward it to', 'report@phishing.gov.uk']],
    CA: [['Canadian Anti-Fraud Centre', 'reportcyberandfraud.canada.ca', 'https://reportcyberandfraud.canada.ca/'], ['By phone', '1-888-495-8501']],
    DE: [['Police (Onlinewache)', 'portal.onlinewache.polizei.de', 'https://portal.onlinewache.polizei.de/de/'], ['Block a bank card', '116 116']],
    NZ: [['National Cyber Security Centre', 'ncsc.govt.nz/report', 'https://www.ncsc.govt.nz/report/']],
    SG: [['ScamShield Helpline', '1799'], ['Report a scam', 'scamshield.gov.sg', 'https://www.scamshield.gov.sg/']]
  };
  window.SPOT_MSGS = LIST.map(function (a) { en[a[0]] = a[7]; return { id: a[0], ch: a[1], from: a[2], time: a[3], scam: !!a[4], senderFlag: !!a[5], attach: a[6] || undefined }; });
  window.SPOT_WORLD = {
    demo: 'card_used', lens: [8, 16, 24], group: 12, paper: R.p ? 'letter' : 'a4', report: REPORT[R.c] || null, checked: EDU.dayText(2026, 12, 31),
    flags: { remote: '🖥️', recv: '📲' }, ch: { call: '📞', dm: '👤', web: '🖥️' },
    /* a web or email address that ends in .example, a masked phone number */
    token: /((?:[\w.-]+@)?(?:[a-z0-9-]+\.)+example(?:\/[\w-]+)?)|(\+[\dX]{1,4} XXX XXX \d{3,4})/gi
  };
})();
