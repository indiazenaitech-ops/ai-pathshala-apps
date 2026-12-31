/* Workplace Scam Drill outside India (AGENTS.md "Outside India"): window.DRILL_WORLD, only there. 24 other scenarios (17 scams, 7 real messages) in the visitor's money, words and clock; own lines and addresses on the posters.
   Every firm is invented and every address ends in .example, which exists only for examples (RFC 2606); numbers are masked. Texts of the page: APP_WORLD (strings.js, end). Loaded after content.js and before app.js. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD;
  function is(list) { return (' ' + list + ' ').indexOf(' ' + R.c + ' ') >= 0; }
  /* another language abroad: the texts that are different there stay in English, the rest in that language */
  Object.keys(window.APP_STRINGS).forEach(function (L) { Object.keys(X).forEach(function (k) { window.APP_STRINGS[L][k] = X[k]; }); });

  /* an amount that sounds right in the country's money: usd = what it would be in dollars */
  function m(usd) { return EDU.cur + EDU.fmt(EDU.sample(usd * 20)); }
  function clock(h, min) { return new Date(2026, 0, 5, h, min).toLocaleTimeString(EDU.tag, { hour: 'numeric', minute: '2-digit' }).replace(/\u202f/g, ' '); }
  function num(end) { return '+' + R.tel + ' XXX XXX ' + end; }
  /* the paper that every employee gets for the tax office. Names from irs.gov and gov.uk, opened on 31 December 2026; elsewhere a general word */
  var tax = R.c === 'US' ? 'W-2 forms' : R.c === 'GB' ? 'P60 forms' : 'yearly tax statements';
  var hall = is('US CA PH') ? 'parking garage' : 'car park', post = is('US CA PH AU NZ') ? 'mail' : 'post', phone = is('US CA PH') ? 'cell phone' : 'mobile phone';
  var paper = m(3860), order = m(12400);

  /* id, channel, from, to, time, scam, category, sender is a flag, attachment, words */
  var LIST = [
    ['ceo_gift', 'wa', num('4821'), '', clock(9, 12), 1, 'impersonation', 1, '', { title: 'The boss on a new number wants gift cards', ctx: 'A chat message to somebody in accounts. The photo is the one of the CEO from the company website.', who: 'Martin Hale, CEO (new number)', subject: '',
      text: 'Hi, this is Martin. [[sender|My phone is broken, please use this number for now.]] I am in a meeting with a client. [[money|Buy 10 gift cards of ' + m(100) + ' each]] and send me the codes [[urgent|within 30 minutes]]. [[secret|Please tell nobody, it is a surprise for the team.]]',
      why: 'Anybody can copy a photo from the website and write from a new number. No boss pays a client or a team with gift card codes, and a code that has been sent is money that is gone.',
      todo: 'Buy nothing. Call the boss on the number you have always had, or walk over. Then warn the others: the same message has probably gone to several people.' }],
    ['it_notice', 'email', 'it@corvane.example', 'everybody@corvane.example', clock(10, 0), 0, 'phishing', 0, '', { title: 'New password rule from IT', ctx: 'An email to everybody, from the company\'s own IT team. Your company is Corvane Furniture, its address is corvane.example.', who: 'Corvane IT', subject: 'Longer passwords from the 15th',
      text: 'Hello everybody, from the 15th passwords need at least 14 characters. [[ok|You do not have to do anything today.]] When yours runs out, change it [[ok|on the company page that you always use]]. [[ok|We never ask for your password, not by email and not on the phone.]] Questions? We are on the second floor.',
      why: 'The address is the company\'s own. There is no link, no file, no deadline, and nobody asks for a password. A real notice tells you what will happen and lets you find the way yourself.',
      todo: 'Nothing for now. If you are not sure about a notice, ask IT on the number you know.' }],
    ['bank_change', 'email', 'accounts@pellworth-billing.example', 'accounts@corvane.example', clock(11, 40), 1, 'payment', 1, '', { title: 'A supplier has "new bank details"', ctx: 'An email to accounts about an open invoice of ' + paper + '. Your paper supplier is Pellworth, its address is pellworth.example.', who: 'Pellworth Paper, Accounts', subject: 'URGENT: new bank details for invoice 20931',
      text: 'Dear Sir or Madam, [[newacct|our bank account has changed after an audit. Please pay the open invoice of ' + paper + ' to the new account below.]] [[urgent|The payment has to go out today]], otherwise your order will be delayed. [[sender|Please answer only to this address]], our phones are out of order.',
      why: 'This trick costs companies a great deal of money. Criminals read or copy the emails of a supplier and send "new bank details". The address is only similar, the phones "are out of order" so that you cannot ask, and everything is urgent.',
      todo: 'Never change bank details because of an email. Call the supplier on the number in your own records. Two people should approve every change of an account.' }],
    ['payroll_change', 'email', 'emma.baker@webletter.example', 'hr@corvane.example', clock(8, 20), 1, 'payment', 1, '', { title: 'An employee wants the salary on another account', ctx: 'You work in HR. Emma is a colleague from sales, and salaries go out in two days.', who: 'Emma Baker', subject: 'My salary account',
      text: 'Hi, [[newacct|I have changed my bank and would like my salary on the new account from this month]]. [[urgent|Can you do it before the next payday?]] [[odd|I cannot get into the HR system at the moment]], so I am sending you the number here. Thank you! Emma',
      why: 'The name is right, the address is not: it is a private mailbox that anybody can open. If you change the account, Emma\'s salary goes to a stranger, and she notices only when it is missing.',
      todo: 'Call Emma or ask her in person before anything is changed, and make changes only in the way that your company has fixed for it.' }],
    ['supplier_reminder', 'email', 'billing@pellworth.example', 'accounts@corvane.example', clock(16, 10), 0, 'payment', 0, '', { title: 'A payment reminder from a supplier you know', ctx: 'From the paper supplier that you pay every month, from its usual address.', who: 'Pellworth Paper, Billing', subject: 'Reminder: invoice 20877 is due on the 10th',
      text: 'Hello, a friendly reminder that invoice 20877 for ' + m(860) + ' is due on the 10th. [[ok|Our bank details are the same as always, you find them on the invoice you already have.]] [[ok|If you ever get an email with other bank details, please call us before you pay.]] Thank you, Laura',
      why: 'The usual address, no new account, no threat, and the supplier itself asks you to call if anything looks different. That is how a real business partner writes.',
      todo: 'Pay it in the normal way, to the account in your records.' }],
    ['tax_forms', 'email', 'martin.hale@corvane-office.example', 'payroll@corvane.example', clock(7, 50), 1, 'data', 1, '', { title: 'The "boss" asks for everybody\'s tax papers', ctx: 'You do the payroll. The email comes early in the morning, with the name of the CEO.', who: 'Martin Hale', subject: 'Quick favour',
      text: 'Good morning, [[data|please send me the ' + tax + ' of all employees as one PDF]], I need them for a review. [[urgent|I have to hand them in at 10.]] [[secret|No need to copy anybody in.]] Sent from my phone',
      why: 'These papers hold names, addresses, tax numbers and salaries: everything a thief needs to pretend to be your colleagues. The address is corvane-office.example, not corvane.example.',
      todo: 'Do not answer. Call the boss on the known number. Papers about employees never go out by email because somebody asks for them.' }],
    ['shared_doc', 'email', 'share@sheetlark.example', 'you@corvane.example', clock(13, 25), 1, 'phishing', 1, '', { title: 'Somebody shared a document with you', ctx: 'You are not expecting a document. Noah is a colleague from another floor.', who: 'Noah via Sheetlark', subject: 'Noah shared "Salaries next year" with you',
      text: 'Noah has shared a document with you: [[prize|"Salaries next year, confidential"]]. [[link|Open it here: corvane.sheetlark.example/login]] [[otp|Sign in with your work email and password to read it.]] [[urgent|The link works until tonight.]]',
      why: 'The title makes you curious, and the page behind the link looks like your normal sign-in. Whatever you type there goes to the sender, and with it your mailbox. The last part of the address is sheetlark.example, not your company.',
      todo: 'Do not sign in. Ask Noah on another channel whether he sent anything. If you did type in your password: change it at once and tell IT.' }],
    ['voice_clone', 'call', num('9067'), '', clock(17, 48), 1, 'impersonation', 1, '', { title: 'The voice of the boss wants a transfer', ctx: 'A call from a number you do not know. The voice sounds exactly like your boss, with an airport in the background.', who: '"Martin Hale" (it is his voice)', subject: '',
      text: '"Hi, it\'s me, I am at the airport, sorry for the noise. [[urgent|You have to transfer ' + order + ' for me right now]], a new supplier is waiting for it. [[newacct|I will send you the account number in the chat.]] [[secret|Don\'t call back, I am boarding, just do it.]]"',
      why: 'A short piece of a video or a speech is enough for a computer to copy a voice. A new account, a hurry and "don\'t call back" are the real signs, however real the voice sounds.',
      todo: 'Say that you will call back, hang up, and call the number you know. Agree on a code word in your team for such calls, and never leave out the second approval.' }],
    ['parcel', 'sms', is('US CA') ? 'XX-905' : 'PARCELWING', '', clock(10, 30), 0, 'phishing', 0, '', { title: 'A text about a delivery you expect', ctx: 'You ordered paper last week, and Pellworth told you that Parcelwing brings it.', who: 'Parcelwing', subject: '',
      text: 'Your 3 boxes from Pellworth [[ok|come today between 2 and 5 pm]]. [[ok|There is nothing to pay.]] [[ok|To follow them, type your delivery number into our website or app.]]',
      why: 'It fits an order that you know, wants no money and has no link to tap. A real delivery message only informs you.',
      todo: 'Tell the front desk. If a parcel message ever wants a fee, stop and look on the website of the delivery company yourself.' }],
    ['mfa', 'notif', 'SignInHelper', '', clock(0, 42), 1, 'device', 0, '', { title: 'The seventh sign-in request of the night', ctx: 'Your phone has been buzzing since midnight: approve the sign-in to your work account? Then somebody calls.', who: 'SignInHelper app', subject: '',
      text: '[[otp|Somebody is signing in to your work account on a new device. Approve?]] [[odd|(This is request number 7 since midnight.)]] And the caller says: "[[urgent|This is IT, we are repairing a server. Please press Approve so that the messages stop.]]"',
      why: 'The attacker already has your password and only needs your thumb. The requests come until somebody is tired enough to press Approve, and the "IT" caller is part of it.',
      todo: 'Press Deny every time. Change your password now, from a device you trust, and tell IT in the morning: your password is known to somebody.' }],
    ['meeting_invite', 'cal', 'invites@meet-planner.example', '', clock(14, 0), 1, 'phishing', 1, '', { title: 'A meeting that nobody told you about', ctx: 'This meeting is suddenly in your calendar for this afternoon. Nobody in the team knows about it.', who: 'Contract renewal, last review', subject: '',
      text: '[[odd|Organiser: Legal Team.]] [[threat|Whoever does not take part accepts the new contract.]] Join here: [[link|corvane.meet-planner.example/join]] [[remote|To hear the sound you have to install the meeting add-on first.]]',
      why: 'Many calendars show an invitation at once, even from strangers. The "add-on" is the attack: it is a program that opens your computer. A real team would sign with a name.',
      todo: 'Do not press Accept or Decline, because both tell the sender that you are there. Report it to IT, who can remove it for everybody.' }],
    ['invoice_exe', 'email', 'orders@quorvale-trading.example', 'accounts@corvane.example', clock(7, 55), 1, 'device', 0, 'Invoice_2210.pdf.exe', { title: 'An invoice that ends in .exe', ctx: 'An email to accounts from a company that you do not remember.', who: 'Quorvale Trading', subject: 'Invoice, please pay',
      text: '[[odd|Dear Sir,]] please find the invoice for last week\'s delivery. [[attach|File: Invoice_2210.pdf.exe (412 KB)]] [[urgent|Please pay today]] and confirm. [[odd|Kind regards, Accounts]]',
      why: 'A file that ends in .exe is a program and not a PDF; the ".pdf" in the name is only there to calm you. Once opened, it can lock every computer in the office.',
      todo: 'Do not open the file. Send the email to IT and look up whether you ever bought anything there. Let your computers show file endings, so that such names stand out.' }],
    ['bank_fraud', 'call', num('0000'), '', clock(16, 50), 1, 'impersonation', 0, '', { title: 'The bank\'s "fraud team" needs your code', ctx: 'The phone shows the name of the company\'s bank. At the same moment a text with a code arrives.', who: '"Tallbrook Bank, fraud team"', subject: '',
      text: '"[[threat|Somebody is paying ' + m(4900) + ' with your company card right now.]] I can stop it, but [[urgent|we have less than a minute]]. [[otp|Read me the code that has just arrived.]] [[secret|Stay on the line and do not call anybody.]]"',
      why: 'The code belongs to a payment that the caller is making at this moment. Reading it out finishes the payment. And the name on the screen can be faked.',
      todo: 'Hang up. Block the card in the app of the bank, or call the number on the back of the card. Never read out a code.' }],
    ['card_alert', 'sms', is('US CA') ? 'XX-731' : 'TALLBROOK', '', clock(14, 0), 0, 'payment', 0, '', { title: 'A message about a payment you made', ctx: 'Accounts paid the paper supplier an hour ago.', who: 'Tallbrook Bank', subject: '',
      text: '[[ok|' + m(860) + ' paid to Pellworth Paper]] from the account ending in 4471. [[ok|If it was not you, call the number on the back of your card.]]',
      why: 'It fits the payment of today, has no link and no number, and points you to the number that is already on your own card.',
      todo: 'Compare it with your list of payments. If one does not fit, call the bank at once.' }],
    ['it_remote', 'call', num('2270'), '', clock(14, 25), 1, 'device', 1, '', { title: '"IT support" wants to see your screen', ctx: 'You did not report a problem. The caller knows your name and the name of your company.', who: '"Support of your software provider"', subject: '',
      text: '"Good afternoon, [[threat|your computer has been sending viruses since this morning]]. I can repair it in two minutes. [[remote|Please install the help program from my link and read me the 9-digit number on your screen.]] [[otp|After that, open your mailbox and type in your password, so that I can test it.]]"',
      why: 'With the 9-digit number the caller moves your mouse and reads your files. Names and phone numbers of employees are easy to find on the internet and prove nothing.',
      todo: 'Hang up and call your own IT on the known number. If something was installed: pull the network cable or switch off the Wi-Fi, leave the computer on, and call IT.' }],
    ['boss_ask', 'wa', 'saved contact', '', clock(12, 10), 0, 'impersonation', 0, '', { title: 'The boss asks for something normal', ctx: 'From the number of your boss that has been in your phone for two years.', who: 'Martin Hale', subject: '',
      text: 'I\'ll be ten minutes late for the meeting at one. [[ok|Could you print the agenda that is in our team folder?]] [[ok|Start without me if you like.]] Thanks!',
      why: 'The number is known, the meeting is in your calendar, and the paper is in a folder that you use every day. Nobody wants money, a code or a secret.',
      todo: 'Print the agenda. Being careful does not mean distrusting everybody: look at what is asked for.' }],
    ['usb', 'other', '', '', clock(8, 10), 1, 'device', 0, '', { title: 'A USB stick in the ' + hall, ctx: 'Monday morning, near the entrance of the office.', who: 'A USB stick on the ground', subject: '',
      text: 'It has a label: [[prize|"Salaries next year, only for managers"]]. A colleague says: "[[remote|Let\'s put it into the computer at the front desk and see whose it is.]]"',
      why: 'Such sticks can be laid out on purpose, with labels that are hard to resist. A program on it can start as soon as it is plugged in and move on through the office.',
      todo: 'Do not plug it in anywhere, not even "only to look". Give it to IT.' }],
    ['qr_poster', 'other', '', '', clock(8, 35), 1, 'phishing', 0, '', { title: 'A QR code on a notice in the ' + hall, ctx: 'A printed notice hangs next to the lift. It has the logo of your company, but no name and no date.', who: 'Notice: "New parking rules"', subject: '',
      text: '[[threat|From Monday all cars without a new permit will be towed away.]] Scan the QR code and [[otp|sign in with your work email and password]] to get yours. [[link|corvane.parking-permit.example]] [[urgent|Only until Friday.]]',
      why: 'Anybody can hang up a piece of paper. A QR code is a link that you cannot read, and a phone often has less protection than your work computer.',
      todo: 'Do not scan it. Ask the front desk whether the notice is real, and take it down if nobody knows it. After scanning any code, read the address before you type anything.' }],
    ['client_list', 'wa', num('1156'), '', clock(18, 5), 1, 'data', 0, '', { title: 'A colleague wants the customer list in a private chat', ctx: 'From the number of Oliver in sales, after work.', who: 'Oliver (sales)', subject: '',
      text: 'Hey, I\'m working from home. [[data|Can you export all customers with addresses and phone numbers and send me the file here?]] I\'ll delete it later. [[urgent|I need it in 10 minutes]]. [[secret|No need to tell anybody, it\'s nothing.]]',
      why: 'The names and addresses of customers are entrusted to your company. In a private chat nobody can protect them any more, and you do not even know whether Oliver himself is writing: accounts are taken over every day.',
      todo: 'Say no in a friendly way and call him. Data about customers stays in the systems of the company, and people get only what they need.' }],
    ['hr_closed', 'email', 'hr@corvane.example', 'everybody@corvane.example', clock(9, 45), 0, 'phishing', 0, '', { title: 'The office is closed for two days', ctx: 'An email to everybody, from the usual address of HR.', who: 'HR, Corvane Furniture', subject: 'Closed on Thursday and Friday',
      text: 'Hello everybody, the office is closed this Thursday and Friday while the new windows are put in. [[ok|Please work from home]] or take time off [[ok|in the system that you always use for it]]. [[ok|You do not need to reply.]] Have a good week! Sofia, HR',
      why: 'The company\'s own address, a reason that everybody can check, no link, no file, and nothing to fill in.',
      todo: 'Nothing. If an email about time off or a bonus ever wants you to sign in through a link, go to HR and ask.' }],
    ['register_letter', 'other', '', '', clock(11, 5), 1, 'payment', 0, '', { title: 'An official-looking bill in the ' + post, ctx: 'A letter with a coat of arms and a payment slip, two weeks after your company registered a new brand name.', who: 'Letter: "Central Register of Companies and Brands"', subject: '',
      text: '[[odd|Your entry in our register]] for the coming year: ' + m(389) + '. [[urgent|Please pay within 8 days]] so that [[threat|your entry is not deleted]]. [[money|Use the payment slip below.]] In very small print: "This is an offer. You are free not to accept it."',
      why: 'It is not a bill at all: it is an offer that is made to look like one. The senders read public registers and write to every new company. Nothing is deleted if you do not pay.',
      todo: 'Read the small print before you pay anything that you did not order. Keep a list of the offices and suppliers that you really pay, and compare.' }],
    ['wifi', 'other', 'Airport_Free_WiFi', '', clock(6, 30), 1, 'device', 0, '', { title: 'Free Wi-Fi asks for your email password', ctx: 'You wait for your flight and want to approve two payments.', who: 'Sign-in page of the airport Wi-Fi', subject: '',
      text: 'Welcome to Airport_Free_WiFi! [[otp|To go online, sign in with your work email and its password.]] [[prize|Your first two hours are free.]] And on the screen of your laptop, [[data|the page where you approve payments of the company]] is still open.',
      why: 'Anybody can open a network and give it a nice name. No Wi-Fi needs the password of your mailbox. If you type it in, the owner of the network can read your mail.',
      todo: 'Use the hotspot of your ' + phone + ' for work. Never type a work password into a Wi-Fi page, and approve payments when you are back in a network you trust.' }],
    ['login_code', 'sms', is('US CA') ? 'XX-482' : 'CORVANE', '', clock(9, 2), 0, 'device', 0, '', { title: 'A sign-in code you asked for', ctx: 'You have just typed your password into the company\'s sign-in page, on your own computer.', who: 'Corvane sign-in', subject: '',
      text: '[[ok|Your code for the sign-in that you just started is 482913.]] It works for 5 minutes. [[ok|Do not give it to anybody, not even to IT.]]',
      why: 'You started the sign-in yourself a few seconds ago, and the message wants nothing from you. A code is only for the page in front of you.',
      todo: 'Type it in there and nowhere else. If a code arrives and you did nothing, somebody knows your password: change it and tell IT.' }],
    ['door', 'other', '', '', clock(13, 5), 1, 'device', 0, '', { title: 'Somebody without a badge at the door', ctx: 'The side entrance after lunch. It opens only with a badge.', who: 'A man with two big boxes', subject: '',
      text: '"Hi, could you hold the door for me? [[odd|My badge is in the car]], and these are heavy. [[urgent|They are waiting for me upstairs]], [[threat|your boss will be angry if this is late again]]."',
      why: 'Polite people hold doors, and that is the whole trick. Once inside, nobody asks any more: a free desk, a printer or an open computer is enough.',
      todo: 'Stay friendly and take him to the front desk: "I\'ll help you carry, we\'ll get you a visitor\'s badge." Nobody with a good reason minds that.' }]
  ];
  /* the words of North America, and the spelling of the United States and the countries that write like it */
  if (R.tag === 'en-US' || R.c === 'CA') LIST.forEach(function (a) { Object.keys(a[9]).forEach(function (k) {
    a[9][k] = a[9][k].replace(/Organiser/g, 'Organizer').replace(/\blift\b/g, 'elevator').replace(/\bparcel\b/g, 'package'); if (R.tag === 'en-US') a[9][k] = a[9][k].replace(/favour/g, 'favor');
  }); });
  var en = {};
  Object.keys(window.APP_CONTENT).forEach(function (L) { window.APP_CONTENT[L].scenarios = en; });
  /* Who takes reports, from its own pages, all opened on 31 December 2026 (consumer.ftc.gov, ic3.gov, gov.uk/report-suspicious-emails-websites-phishing, nidirect.gov.uk/articles/reporting-scam, antifraudcentre-centreantifraude.ca, polizei.de, ncsc.govt.nz, scamshield.gov.sg).
     In any other country people write their own line. Look at them again when you change something here. */
  var REPORT = {
    US: [['ic3.gov', 'https://www.ic3.gov/', 'FBI Internet Crime Complaint Center: scams and crime over the internet.'], ['ReportFraud.ftc.gov', 'https://reportfraud.ftc.gov/', 'Federal Trade Commission: scams and phishing attempts.']],
    GB: [['reportfraud.police.uk', 'https://www.reportfraud.police.uk/reporting-a-fraud', 'Report Fraud, for England, Wales and Northern Ireland. In Scotland: Police Scotland.'], ['report@phishing.gov.uk', 'mailto:report@phishing.gov.uk', 'Forward suspicious emails here (National Cyber Security Centre), suspicious texts to 7726.']],
    CA: [['reportcyberandfraud.canada.ca', 'https://reportcyberandfraud.canada.ca/', 'Canadian Anti-Fraud Centre, by phone 1-888-495-8501.']],
    DE: [['portal.onlinewache.polizei.de', 'https://portal.onlinewache.polizei.de/de/', 'Onlinewache: report fraud to the police online.']],
    NZ: [['ncsc.govt.nz/report', 'https://www.ncsc.govt.nz/report/', 'National Cyber Security Centre: report an online issue.']],
    SG: [['scamshield.gov.sg', 'https://www.scamshield.gov.sg/', 'ScamShield, helpline 1799.']]
  };
  window.DRILL_DATA = LIST.map(function (a) {
    en[a[0]] = a[9];
    var d = { id: a[0], ch: a[1], from: a[2], time: a[4], scam: !!a[5], cat: a[6] }; if (a[3]) d.to = a[3]; if (a[7]) d.senderFlag = true; if (a[8]) d.attach = a[8]; return d;
  });
  window.DRILL_WORLD = {
    report: REPORT[R.c] || null, checked: EDU.dayText(2026, 12, 31), ch: { cal: '📅', other: '🏢' },
    paper: R.p ? 'letter' : 'a4', papers: { letter: [279.4, 215.9, 'letter', 'US Letter'], a4: [297, 210, 'A4', 'A4'] },
    /* a web or email address that ends in .example */
    url: /((?:[\w.-]+@)?(?:[a-z0-9-]+\.)+example(?:\/[\w-]+)?)/gi
  };
})();
