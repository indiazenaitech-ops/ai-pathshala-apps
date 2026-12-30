/* AI Pathshala video lessons with a built-in player.
   Cards show the YouTube thumbnail; pressing play swaps in the privacy-enhanced YouTube player (youtube-nocookie.com),
   so nothing loads from YouTube until someone chooses to watch. Videos with a `from` time appear only after it
   (scheduled premieres). Used by index.html (#videos, latest few) and videos.html (all, with a language filter).
     EDUVideos.render(box, { limit: 3, filter: true|false })
   To add a video: put it at the TOP of VIDEOS (newest first). Titles are shown as published on YouTube.
   cat = its group (CATS below: chat claude canva notebook how safe study work), s: 1 = a Short (upright card), min = length of a
   full lesson, app = the slug of the site tool it shows (adds an "Open this tool" link). */
(function () {
  'use strict';
  var VIDEOS = [
    {"id": "8HWKBHtCyKY", "lang": "en", "cat": "study", "date": "2026-12-29", "s": 1, "title": "One free website for students, teachers and parents | Learn AI, study, play"},
    {"id": "lt3y1n3rfhU", "lang": "hi", "cat": "study", "date": "2026-12-29", "s": 1, "title": "छात्र, टीचर और माता-पिता के लिए एक मुफ़्त वेबसाइट | AI सीखें, पढ़ें, खेलें"},
    {"id": "8RGcRk4XzTs", "lang": "hi", "cat": "how", "date": "2026-12-29", "min": 11, "title": "LLM क्या है? अपने लैपटॉप पर अपना AI मॉडल बनाइए | LLM Explained in Hindi, ₹0"},
    {"id": "4xAInsL3n0I", "lang": "hi", "cat": "chat", "date": "2026-12-26", "min": 19, "title": "Teachers के लिए ChatGPT Full Course in Hindi | 20 काम, मुफ़्त, बिना लॉग इन"},
    {"id": "f3lClaHc5Mc", "lang": "hi", "cat": "chat", "date": "2026-12-25", "min": 12, "title": "ChatGPT Full Course in Hindi | 12 असली काम, बिना अकाउंट, मुफ़्त"},
    {"id": "jC-kTgY3iQ8", "lang": "en", "cat": "how", "date": "2026-12-09", "s": 1, "title": "5 internet myths, busted"},
    {"id": "947p-liQpjA", "lang": "en", "cat": "how", "date": "2026-12-08", "s": 1, "title": "The AI that nearly invited Mum"},
    {"id": "-mwQc72V9NU", "lang": "en", "cat": "how", "date": "2026-12-08", "s": 1, "title": "4 GPS myths, busted"},
    {"id": "Seu2qOqcg1M", "lang": "en", "cat": "safe", "date": "2026-12-07", "s": 1, "title": "Two habits that beat voice-clone scams"},
    {"id": "vW7v4kPncS8", "lang": "en", "cat": "how", "date": "2026-12-07", "s": 1, "title": "4 myths about the algorithm"},
    {"id": "3DIXzH_Qqe0", "lang": "en", "cat": "how", "date": "2026-12-06", "s": 1, "title": "What your UPI PIN really does"},
    {"id": "M7yN0VAmhZI", "lang": "en", "cat": "how", "date": "2026-12-06", "s": 1, "title": "Who owns the internet?"},
    {"id": "0FKmbReZFeg", "lang": "en", "cat": "safe", "date": "2026-12-05", "s": 1, "title": "Deepfakes now work live, on a video call"},
    {"id": "RYUKvv2bLpM", "lang": "en", "cat": "how", "date": "2026-12-05", "s": 1, "title": "How does your phone know where you are?"},
    {"id": "1DGRjWnEGeA", "lang": "en", "cat": "how", "date": "2026-12-04", "s": 1, "title": "Two AI agents stuck saying thank you"},
    {"id": "ZYx_xvzHbgI", "lang": "en", "cat": "how", "date": "2026-12-04", "s": 1, "title": "Your feed is a mirror, not a window"},
    {"id": "MtddJCmBgDc", "lang": "en", "cat": "safe", "date": "2026-12-03", "s": 1, "title": "The name on your screen can lie"},
    {"id": "xxI4ODl1_tE", "lang": "en", "cat": "safe", "date": "2026-12-03", "s": 1, "title": "The fake buyer UPI scam"},
    {"id": "Nxigf17lpAE", "lang": "en", "cat": "how", "date": "2026-12-02", "s": 1, "title": "How a web page hijacks an AI agent"},
    {"id": "a_ybtCGRG3Y", "lang": "en", "cat": "how", "date": "2026-12-02", "s": 1, "title": "The internet is under the ocean"},
    {"id": "oSx_X25AaZY", "lang": "en", "cat": "safe", "date": "2026-12-01", "s": 1, "title": "The fake police video call"},
    {"id": "tyXfRrq_geQ", "lang": "en", "cat": "how", "date": "2026-12-01", "s": 1, "title": "GPS only works because of Einstein"},
    {"id": "Aq9ZFtV7pz8", "lang": "en", "cat": "how", "date": "2026-11-30", "s": 1, "title": "How a machine clones a voice"},
    {"id": "fZRbcA6GcAo", "lang": "en", "cat": "safe", "date": "2026-11-30", "min": 19, "title": "How Deepfakes and Voice Cloning Work: And How to Protect Your Family"},
    {"id": "2exYZ0TevjY", "lang": "en", "cat": "how", "date": "2026-11-30", "s": 1, "title": "Is your phone listening to you?"},
    {"id": "XgyBGNv2CPQ", "lang": "en", "cat": "how", "date": "2026-11-29", "s": 1, "title": "If AI agents had a group chat"},
    {"id": "SrEYlP_nivk", "lang": "en", "cat": "safe", "date": "2026-11-29", "s": 1, "title": "Never scan a QR code to RECEIVE money"},
    {"id": "TdA0A1TP6vg", "lang": "en", "cat": "how", "date": "2026-11-28", "min": 20, "title": "How Apps Know What You Want to Watch: Recommendation Algorithms Explained"},
    {"id": "Vg2k6LYqWuY", "lang": "en", "cat": "how", "date": "2026-11-26", "min": 19, "title": "How UPI Works: Where Your Money Goes in 3 Seconds"},
    {"id": "wN1n04Zt854", "lang": "en", "cat": "how", "date": "2026-11-24", "min": 20, "title": "How GPS Works: How Your Phone Knows Where You Are (Explained Simply)"},
    {"id": "5S_aMxlrPlk", "lang": "en", "cat": "how", "date": "2026-11-23", "min": 19, "title": "If AI Agents Had a Group Chat (How AI Agents Really Work)"},
    {"id": "-kmmAHC4V74", "lang": "en", "cat": "how", "date": "2026-11-22", "min": 19, "title": "How the Internet Actually Works: What Happens When You Press Enter"},
    {"id": "PhjlveaBG7Y", "lang": "en", "cat": "how", "date": "2026-11-21", "min": 20, "title": "How AI Image Generators Work: From Pure Noise to a Picture"},
    {"id": "bLMKevonnRQ", "lang": "en", "cat": "how", "date": "2026-11-20", "min": 9, "title": "How AI Chatbots Actually Work: The One Trick Behind Every Answer"},
    {"id": "Eh_ovI4pLyA", "lang": "hi", "cat": "work", "date": "2026-11-01", "s": 1, "app": "pdf-compress-convert", "title": "PDF बहुत बड़ी है? फ़ॉर्म के लिए 200 KB से छोटी कीजिए 🗜️"},
    {"id": "eOPFgr-tBNQ", "lang": "hi", "cat": "work", "date": "2026-10-31", "s": 1, "app": "gst-calculator", "title": "GST जोड़ना या घटाना, एक सेकंड में | CGST, SGST, IGST 🧮"},
    {"id": "GxzRWxDdP-g", "lang": "hi", "cat": "study", "date": "2026-10-30", "s": 1, "app": "graph-plotter", "title": "कोई भी फलन लिखिए, ग्राफ़ तुरंत! कक्षा 9-12 गणित | मुफ़्त ऐप 📈"},
    {"id": "_7ieQSoHPMo", "lang": "hi", "cat": "work", "date": "2026-10-29", "s": 1, "app": "image-to-text", "title": "फ़ोटो से हिंदी टेक्स्ट, बिना टाइप किए | मुफ़्त OCR ऐप 📄"},
    {"id": "Z6YUXjm-67k", "lang": "hi", "cat": "study", "date": "2026-10-28", "s": 1, "app": "typing-tutor", "title": "बिना देखे टाइपिंग सीखिए, अंग्रेज़ी और हिंदी | मुफ़्त ऐप ⌨️"},
    {"id": "9FAnsB1PmLk", "lang": "hi", "cat": "work", "date": "2026-10-27", "s": 1, "app": "whatsapp-business-kit", "title": "ग्राहक को WhatsApp मैसेज, एक टैप में, नंबर सेव किए बिना 💬"},
    {"id": "icmTjIYR9Oc", "lang": "hi", "cat": "study", "date": "2026-10-26", "s": 1, "app": "periodic-table", "title": "आवर्त सारणी, एक टैप में: बोर मॉडल, विन्यास और क्विज़ ⚛️"},
    {"id": "GYovTxK89KQ", "lang": "hi", "cat": "work", "date": "2026-10-25", "s": 1, "app": "biodata-maker", "title": "शादी का बायोडाटा फ़ोन पर बनाइए, 8 सुंदर डिज़ाइन | मुफ़्त ऐप 💍"},
    {"id": "szVgOMB7Wts", "lang": "hi", "cat": "study", "date": "2026-10-24", "s": 1, "app": "chatbot-builder", "title": "अपना चैटबॉट बनाइए, बिना कोडिंग, हिंदी में | AI सीखने का ऐप 🤖"},
    {"id": "dx73ANWsqhI", "lang": "hi", "cat": "work", "date": "2026-10-23", "s": 1, "app": "form-photo-resizer", "title": "फ़ॉर्म में फ़ोटो रिजेक्ट? सही साइज़ और KB में बनाइए, मुफ़्त 📸"},
    {"id": "ivskhYSK15Q", "lang": "hi", "cat": "study", "date": "2026-10-22", "s": 1, "app": "worksheet-generator", "title": "गणित की वर्कशीट सेकंडों में, उत्तर-कुंजी के साथ | मुफ़्त ✏️"},
    {"id": "gH6c0xZVWGo", "lang": "hi", "cat": "work", "date": "2026-10-21", "s": 1, "app": "emi-savings-calculator", "title": "होम लोन पर ₹32 लाख ब्याज? प्रीपेमेंट से बचत देखिए | EMI ऐप 🏠"},
    {"id": "fgHDMVFCCCU", "lang": "hi", "cat": "study", "date": "2026-10-20", "s": 1, "app": "neural-network-playground", "title": "मशीन सीखती कैसे है? न्यूरल नेटवर्क आँखों के सामने | AI ऐप 🧠"},
    {"id": "CurUn0wblyc", "lang": "hi", "cat": "work", "date": "2026-10-19", "s": 1, "app": "krutidev-unicode", "title": "कृतिदेव को यूनिकोड हिंदी में बदलिए, एक टैप में | मुफ़्त ऐप ⌨️"},
    {"id": "BsPw0KysMAs", "lang": "en", "cat": "notebook", "date": "2026-10-19", "s": 1, "title": "Useful tips | Gemini Notebook (NotebookLM) lesson 7"},
    {"id": "XMHta6aIqQI", "lang": "hi", "cat": "work", "date": "2026-10-18", "s": 1, "app": "gst-invoice-maker", "title": "GST बिल मुफ़्त में बनाइए, टैक्स अपने आप + UPI QR | फ़ोन पर 🧾"},
    {"id": "uXX4E9RZ2Mk", "lang": "en", "cat": "notebook", "date": "2026-10-18", "s": 1, "title": "Infographic, slides and sharing | Gemini Notebook (NotebookLM) lesson 6"},
    {"id": "YAZQyCXMV7c", "lang": "hi", "cat": "work", "date": "2026-10-17", "s": 1, "app": "salary-tax-calculator", "title": "12 लाख CTC, हाथ में कितना आएगा? इन-हैंड सैलरी और टैक्स 💰"},
    {"id": "xnM67svTCTE", "lang": "en", "cat": "notebook", "date": "2026-10-17", "s": 1, "title": "Podcast and video overviews | Gemini Notebook (NotebookLM) lesson 5"},
    {"id": "wUJCdjSrFzg", "lang": "hi", "cat": "work", "date": "2026-10-16", "s": 1, "app": "resume-builder", "title": "नौकरी वाला रिज़्यूमे / CV, फ़ोन पर, मुफ़्त PDF | 5 टेम्पलेट 📄"},
    {"id": "lh8JBOt5XU4", "lang": "en", "cat": "notebook", "date": "2026-10-16", "s": 1, "title": "Mind map, flashcards, quiz | Gemini Notebook (NotebookLM) lesson 4"},
    {"id": "nb7WzK6M7qk", "lang": "hi", "cat": "work", "date": "2026-10-15", "s": 1, "app": "upi-qr-standee", "title": "दुकान का UPI QR स्टैंडी, मिनटों में, मुफ़्त | प्रिंट कीजिए 🧾"},
    {"id": "zaIiBAvlGrY", "lang": "en", "cat": "notebook", "date": "2026-10-15", "s": 1, "title": "Add your notes and sources | Gemini Notebook (NotebookLM) lesson 2"},
    {"id": "IegDNeRaXTI", "lang": "en", "cat": "notebook", "date": "2026-10-15", "s": 1, "title": "Ask questions, get proof | Gemini Notebook (NotebookLM) lesson 3"},
    {"id": "kT606_k5GQo", "lang": "en", "cat": "notebook", "date": "2026-10-15", "s": 1, "title": "First look at Gemini Notebook | Gemini Notebook (NotebookLM) lesson 1"},
    {"id": "j4-PxTIPgyc", "lang": "en", "cat": "notebook", "date": "2026-10-14", "min": 11, "title": "Google's FREE AI Study Tool: Gemini Notebook (NotebookLM) Full Tutorial for Beginners"},
    {"id": "eeuw_9S93-M", "lang": "hi", "cat": "study", "date": "2026-10-14", "s": 1, "app": "flashcards", "title": "पढ़ाई याद नहीं रहती? फ़्लैशकार्ड से पक्का याद कीजिए 🧠"},
    {"id": "LoIBTqsMoSg", "lang": "hi", "cat": "work", "date": "2026-10-13", "s": 1, "app": "pdf-merge-split", "title": "कई PDF को एक बनाइए, फ़ोन पर, बिना अपलोड | मुफ़्त ऐप 📑"},
    {"id": "u0MI84ZOxJM", "lang": "hi", "cat": "study", "date": "2026-10-12", "s": 1, "app": "ai-around-us", "title": "डिजिटल तराज़ू AI है या नहीं? खेल-खेल में AI समझिए 🤖"},
    {"id": "4-0LiXppkaQ", "lang": "en", "cat": "canva", "date": "2026-10-11", "min": 11, "title": "Canva for FREE: Full Beginner Tutorial (Templates, Canva AI, Download)"},
    {"id": "FaFck1qEMJc", "lang": "hi", "cat": "work", "date": "2026-10-11", "s": 1, "app": "festival-poster-maker", "title": "त्योहार का पोस्टर, अपनी दुकान के नाम से | मुफ़्त ऐप 🪔"},
    {"id": "I2tkJeflmWw", "lang": "hi", "cat": "chat", "date": "2026-10-11", "min": 7, "title": "AI से PPT कैसे बनाएँ, बिल्कुल फ्री! 1 मिनट में पूरा प्रेजेंटेशन, हिंदी में | Google Gemini Canvas"},
    {"id": "8GbXavPeorU", "lang": "en", "cat": "chat", "date": "2026-10-11", "min": 7, "title": "Make a PPT with AI for FREE in 1 Minute | Google Gemini Canvas → PowerPoint, PDF & Slides (2026)"},
    {"id": "thDJM6vwo4A", "lang": "en", "cat": "chat", "date": "2026-10-11", "min": 11, "title": "Google Gemini FREE in 2026: What You Can Still Do (after the 9 Oct change) | Full Tutorial"},
    {"id": "y-EHD4zHpKw", "lang": "hi", "cat": "chat", "date": "2026-10-11", "min": 12, "title": "Google Gemini अब भी फ्री! 9 अक्टूबर के बदलाव के बाद क्या-क्या मुफ़्त है | पूरा ट्यूटोरियल हिंदी में"},
    {"id": "e3NU5s-HO-Y", "lang": "hi", "cat": "study", "date": "2026-10-10", "s": 1, "app": "python-playground", "title": "फ़ोन पर Python चलाइए, बिना इंस्टॉल! हिंदी मदद के साथ 🐍"},
    {"id": "WGDKfsH6CIs", "lang": "hi", "cat": "study", "date": "2026-10-10", "min": 10, "title": "Teachers के लिए 10 FREE ऐप्स: घंटों का काम मिनटों में | बिना साइन-अप, हिंदी में"},
    {"id": "YqjCjfTzBSw", "lang": "en", "cat": "claude", "date": "2026-10-09", "min": 35, "title": "Claude AI Full Course for Beginners (35 Minutes, 30+ Real Tasks, No Coding)"},
    {"id": "qVEr4OgVcv4", "lang": "hi", "cat": "study", "date": "2026-10-09", "s": 1, "app": "teachable-machine", "title": "कंप्यूटर को आप सिखाइए: सेब या केला? क्लास के लिए AI ऐप 🍎🍌"},
    {"id": "EF_3kFqUg_I", "lang": "hi", "cat": "study", "date": "2026-10-08", "s": 1, "app": "marks-report-card", "title": "रिज़ल्ट और रिपोर्ट कार्ड, अंक भरते ही तैयार | मुफ़्त ऐप"},
    {"id": "PlhugKA5yLE", "lang": "hi", "cat": "study", "date": "2026-10-07", "s": 1, "app": "name-picker", "title": "आज जवाब कौन देगा? क्लास के लिए नाम चुनने वाला पहिया 🎡"},
    {"id": "C5utuk6WhIE", "lang": "hi", "cat": "study", "date": "2026-10-06", "s": 1, "app": "quiz-maker", "title": "5 मिनट में अपनी क्विज़, प्रोजेक्टर पर खेलिए | मुफ़्त ऐप"},
    {"id": "76pVEsgfMQw", "lang": "hi", "cat": "safe", "date": "2026-10-05", "s": 1, "app": "phishing-spotter", "title": "असली या धोखा? बच्चों को स्कैम पहचानना सिखाइए, मुफ़्त खेल 🚩"},
    {"id": "tJJjI8wP7HM", "lang": "hi", "cat": "notebook", "date": "2026-10-04", "s": 1, "title": "नोट्स से माइंड मैप, पोस्टर और 10 स्लाइड्स, फ्री में 🗺️ | NotebookLM हिंदी"},
    {"id": "5vpuhkZFRHo", "lang": "hi", "cat": "notebook", "date": "2026-10-04", "s": 1, "app": "flashcards", "title": "50 फ़्लैशकार्ड और क्विज़ एक क्लिक में, फ्री 🧠 Gemini Notebook | NotebookLM हिंदी"},
    {"id": "W6cEmNh7Ae0", "lang": "en", "cat": "study", "date": "2026-10-04", "min": 10, "title": "10 FREE apps every teacher needs: hours of work in minutes | no sign-up, 12 Indian languages"},
    {"id": "ujG0GfbR_q0", "lang": "hi", "cat": "notebook", "date": "2026-10-03", "s": 1, "app": "read-aloud", "title": "अपने नोट्स से हिंदी पॉडकास्ट, फ्री में 🎧 Gemini Notebook | NotebookLM हिंदी"},
    {"id": "WPHNwflW838", "lang": "hi", "cat": "notebook", "date": "2026-10-03", "min": 13, "title": "NotebookLM (Gemini Notebook) हिंदी में | नोट्स से पॉडकास्ट, क्विज़, माइंड मैप — बिल्कुल फ्री"},
    {"id": "qGryf5HwkAo", "lang": "hi", "cat": "canva", "date": "2026-10-03", "s": 1, "title": "Canva डिज़ाइन फ्री में डाउनलोड, सीधे WhatsApp पर 📲"},
    {"id": "FTJ1FqaSPW4", "lang": "hi", "cat": "canva", "date": "2026-10-02", "s": 1, "title": "अपनी पोस्ट पर अपना लोगो और फ्री स्टिकर 🏷️ Canva हिंदी"},
    {"id": "yfO9e1-sO7U", "lang": "hi", "cat": "canva", "date": "2026-10-02", "s": 1, "title": "Canva में क्या फ्री, क्या पैसे वाला? 👑 ये निशान पहचानिए"},
    {"id": "d_7GlE4P-DU", "lang": "hi", "cat": "canva", "date": "2026-10-02", "s": 1, "title": "अंग्रेज़ी टेम्पलेट से हिंदी दिवाली पोस्ट, फ्री में 🪔 Canva हिंदी"},
    {"id": "LjuTqL1BPT0", "lang": "hi", "cat": "claude", "date": "2026-10-01", "s": 1, "title": "AI ने लिया मेरा मॉक इंटरव्यू 💼 Claude AI हिंदी"},
    {"id": "VckT2Kv_iEM", "lang": "hi", "cat": "claude", "date": "2026-10-01", "s": 1, "title": "बिना कोडिंग के अपनी वेबसाइट, AI से 🌐 Claude AI हिंदी"},
    {"id": "19QCJ4c-8ZI", "lang": "hi", "cat": "claude", "date": "2026-10-01", "s": 1, "title": "हाथ से लिखे नोट्स की फ़ोटो से टाइप नोट्स ✍️ Claude AI हिंदी"},
    {"id": "5W6sQb68FEc", "lang": "hi", "cat": "claude", "date": "2026-09-30", "s": 1, "app": "math-practice", "title": "AI से बच्चों के लिए पहाड़ों का गेम बनाइए 🎮 Claude AI हिंदी"},
    {"id": "DUL4R0LFGdQ", "lang": "hi", "cat": "claude", "date": "2026-09-30", "s": 1, "app": "emi-savings-calculator", "title": "25 लाख के होम लोन पर 27 लाख ब्याज? 😲 AI से EMI कैलकुलेटर"},
    {"id": "MMDR9cWPs88", "lang": "hi", "cat": "claude", "date": "2026-09-30", "s": 1, "title": "AI से दुकान का दिवाली पोस्टर, 2 मिनट में 🪔 Claude AI हिंदी"},
    {"id": "wMTYktka-Ns", "lang": "hi", "cat": "claude", "date": "2026-09-29", "s": 1, "title": "AI ने बनाया ₹20,000 में जयपुर ट्रिप प्लान 🏰 Claude AI हिंदी"},
    {"id": "sM4xj4JKVHI", "lang": "hi", "cat": "canva", "date": "2026-09-29", "s": 1, "app": "prompt-builder", "title": "एक लाइन लिखी, AI ने बना दी पूरी ऑफ़र पोस्ट 😲 Canva AI हिंदी"},
    {"id": "B5MUkyCviXc", "lang": "hi", "cat": "claude", "date": "2026-09-29", "s": 1, "title": "AI से स्कूल प्रोजेक्ट की PPT हिंदी में 📽️ Claude AI"},
    {"id": "LZNg84mZc_A", "lang": "hi", "cat": "canva", "date": "2026-09-29", "min": 12, "title": "Canva फ्री में सीखें हिंदी में | ₹0 में पोस्टर, दिवाली पोस्ट, AI डिज़ाइन और WhatsApp शेयर"},
    {"id": "KSe7BIxraJI", "lang": "hi", "cat": "claude", "date": "2026-09-29", "s": 1, "title": "AI से Excel शीट बनवाइए, फ़ॉर्मूले के साथ 📊 Claude AI हिंदी"},
    {"id": "nbxVpWAi7yM", "lang": "hi", "cat": "claude", "date": "2026-09-28", "s": 1, "title": "AI से शिकायत पत्र और English ईमेल, सेकंडों में ✉️ Claude AI हिंदी"},
    {"id": "CWzus88E6l8", "lang": "hi", "cat": "claude", "date": "2026-09-28", "min": 53, "title": "Claude AI पूरा कोर्स हिंदी में (1 घंटा) | पढ़ाई, दुकान, नौकरी, ऐप, वेबसाइट: असली काम स्क्रीन पर"},
    {"id": "Ev2X6xQ_8WI", "lang": "hi", "cat": "claude", "date": "2026-09-28", "s": 1, "app": "resume-builder", "title": "AI से रिज़्यूमे 1 मिनट में बनाइए 😲 Claude AI हिंदी"},
    {"id": "usEryE8QF0w", "lang": "hi", "cat": "claude", "date": "2026-09-28", "min": 8, "title": "Claude AI से रिज़्यूमे, Excel, PPT और अर्ज़ी बनाइए | रोज़ के 5 काम हिंदी में (भाग 2)"},
    {"id": "XWb7WyRAvgk", "lang": "hi", "cat": "claude", "date": "2026-09-27", "min": 12, "title": "Claude AI कैसे चलाएँ? पूरी ट्रेनिंग हिंदी में | Claude Tutorial for Beginners 2026"}
  ];
  var el = function () { return window.EDU.el.apply(null, arguments); };
  var t = function (k, v) { return window.EDU.t(k, v); };

  function live() {
    var now = Date.now();
    return VIDEOS.filter(function (v) { return !v.from || Date.parse(v.from) <= now; });
  }

  function play(card, v) {
    var frame = el('iframe', {
      src: 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0&modestbranding=1&hl=' + (window.EDU.lang || 'en'),
      title: v.title, allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
      allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin', loading: 'lazy'
    });
    var media = card.querySelector('.vid-media');
    media.innerHTML = '';
    media.appendChild(frame);
  }

  /* Thumbnails come from YouTube's image server, so they are fetched only when a card is about to come on screen
     (200 px away), not when the page opens: a visitor who never scrolls to the videos makes no request to another
     site. The browser's own loading="lazy" starts much earlier (1,250 px or more), which on a short page means at once. */
  var thumbIO = null;
  function thumb(v) {
    var src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    if (!('IntersectionObserver' in window)) return el('img', { src: src, alt: '', loading: 'lazy', width: '480', height: '360' });
    if (!thumbIO) thumbIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var img = e.target, s = img.getAttribute('data-src');
        if (s) { img.src = s; img.removeAttribute('data-src'); }
        thumbIO.unobserve(img);
      });
    }, { rootMargin: '200px 0px' });
    var img = el('img', { 'data-src': src, alt: '', width: '480', height: '360' });
    thumbIO.observe(img);
    return img;
  }

  /* the groups, in the order they are shown; brand names are the same in every language */
  var CATS = [
    { id: 'chat', name: 'ChatGPT & Google Gemini' }, { id: 'claude', name: 'Claude AI' }, { id: 'canva', name: 'Canva' }, { id: 'notebook', name: 'Gemini Notebook (NotebookLM)' },
    { id: 'how', key: 'vid_c_how' }, { id: 'safe', key: 'vid_c_safe' }, { id: 'study', key: 'vid_c_study' }, { id: 'work', key: 'vid_c_work' }
  ];
  function catName(c) { return c.name || t(c.key); }
  /* 3D picture for a group heading (shared/img/vid3d/<id>.webp, Microsoft Fluent Emoji 3D, MIT) */
  function catIcon(id) {
    var s = el('span', { class: 'vid-cat-ic', 'aria-hidden': 'true' });
    s.appendChild(el('img', { src: window.EDU.ROOT + 'shared/img/vid3d/' + id + '.webp', alt: '', width: '96', height: '96', loading: 'lazy', decoding: 'async' }));
    return s;
  }
  /* the tool a video shows, in the reader's language */
  function toolHref(slug) {
    var l = window.EDU.lang || 'en';
    return window.EDU.ROOT + (l === 'en' ? '' : l + '/') + 'apps/' + slug + '/' + (location.protocol === 'file:' ? 'index.html' : '');
  }

  function card(v) {
    var btn = el('button', { class: 'vid-play', type: 'button', 'aria-label': t('vid_play', { title: v.title }) + (v.min ? ', ' + t('vid_min', { n: v.min }) : '') },
      thumb(v),
      el('span', { class: 'vid-btn', 'aria-hidden': 'true', html: '<svg viewBox="0 0 68 48" width="68" height="48"><path d="M66.5 7.7a8.5 8.5 0 0 0-6-6C55.3.3 34 .3 34 .3s-21.3 0-26.5 1.4a8.5 8.5 0 0 0-6 6C.1 12.9.1 24 .1 24s0 11.1 1.4 16.3a8.5 8.5 0 0 0 6 6C12.7 47.7 34 47.7 34 47.7s21.3 0 26.5-1.4a8.5 8.5 0 0 0 6-6c1.4-5.2 1.4-16.3 1.4-16.3s0-11.1-1.4-16.3z" fill="#f00"/><path d="M45 24 27 14v20z" fill="#fff"/></svg>' }),
      v.min ? el('span', { class: 'vid-dur', text: t('vid_min', { n: v.min }) }) : null);
    var c = el('article', { class: 'card vid-card' + (v.s ? ' vid-short' : '') },
      el('div', { class: 'vid-media' }, btn),
      el('div', { class: 'vid-body' },
        el('span', { class: 'vid-lang', text: v.lang === 'hi' ? t('vid_hi') : t('vid_en') }),
        el('h3', { class: 'no-i18n', lang: v.lang, text: v.title }),
        v.app ? el('a', { class: 'vid-tool', href: toolHref(v.app) }, window.EDU.ic3d(v.app, '🧰', 'vid-tool-ic'), el('span', { text: t('vid_tool') })) : null,
        el('a', { class: 'vid-yt', href: 'https://www.youtube.com/watch?v=' + v.id, target: '_blank', rel: 'noopener', text: t('vid_yt') + ' \u2197' })));
    btn.addEventListener('click', function () { play(c, v); });
    return c;
  }

  function chips(bar, options, current, pick) {
    options.forEach(function (f) {
      var b = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(current === f[0]), text: f[1] });
      b.addEventListener('click', function () { pick(f[0]); });
      bar.appendChild(b);
    });
  }

  /* Home page: the newest full lessons. Videos page (opts.filter): every video, in groups, full lessons as a grid
     and Shorts in a row that scrolls sideways, with language and type filters and a jump list of the groups. */
  function render(box, opts) {
    opts = opts || {};
    var state = { lang: 'all', type: 'all' };
    function draw() {
      box.innerHTML = '';
      if (!opts.filter) {
        var g = el('div', { class: 'vid-grid' });
        /* newest full lessons; readers of an Indian language see the Hindi ones first */
        var lessons = live().filter(function (v) { return !v.s; }), pref = (window.EDU.lang || 'en') === 'en' ? 'en' : 'hi';
        lessons = lessons.filter(function (v) { return v.lang === pref; }).concat(lessons.filter(function (v) { return v.lang !== pref; }));
        lessons.slice(0, opts.limit || 3).forEach(function (v) { g.appendChild(card(v)); });
        box.appendChild(g);
        box.appendChild(el('p', { class: 'vid-note', text: t('vid_note') }));
        return;
      }
      var all = live().filter(function (v) {
        return (state.lang === 'all' || v.lang === state.lang) && (state.type === 'all' || (state.type === 'shorts') === !!v.s);
      });
      var bar = el('div', { class: 'vid-filter', role: 'group', 'aria-label': t('vid_title') });
      chips(bar, [['all', t('vid_all')], ['hi', t('vid_hi')], ['en', t('vid_en')]], state.lang, function (k) { state.lang = k; draw(); });
      bar.appendChild(el('span', { class: 'vid-sep', 'aria-hidden': 'true' }));
      chips(bar, [['all', t('vid_all')], ['long', t('vid_long')], ['shorts', t('vid_shorts')]], state.type, function (k) { state.type = k; draw(); });
      box.appendChild(bar);
      var groups = CATS.map(function (c) { return { c: c, list: all.filter(function (v) { return v.cat === c.id; }) }; }).filter(function (g) { return g.list.length; });
      var jump = el('nav', { class: 'vid-jump', 'aria-label': t('vid_title') });
      groups.forEach(function (g) {
        jump.appendChild(el('a', { class: 'vid-jump-a', href: '#v-' + g.c.id }, catIcon(g.c.id), el('span', { text: catName(g.c) }), el('b', { text: window.EDU.fmt(g.list.length) })));
      });
      box.appendChild(jump);
      groups.forEach(function (g) {
        var sec = el('section', { class: 'vid-sec', id: 'v-' + g.c.id, 'aria-labelledby': 'vh-' + g.c.id },
          el('h2', { class: 'vid-sec-h', id: 'vh-' + g.c.id }, catIcon(g.c.id), el('span', { text: catName(g.c) }),
            el('span', { class: 'vid-count', text: t('vid_n', { n: window.EDU.fmt(g.list.length) }) })));
        var long = g.list.filter(function (v) { return !v.s; }), shorts = g.list.filter(function (v) { return v.s; });
        if (long.length) {
          var grid = el('div', { class: 'vid-grid' });
          long.forEach(function (v) { grid.appendChild(card(v)); });
          sec.appendChild(grid);
        }
        if (shorts.length) {
          if (long.length) sec.appendChild(el('h3', { class: 'vid-sub-h' }, catIcon('shorts'), el('span', { text: t('vid_shorts') })));
          var row = el('div', { class: 'vid-row', tabindex: '0', role: 'list', 'aria-label': catName(g.c) + ': ' + t('vid_shorts') });
          shorts.forEach(function (v) { row.appendChild(el('div', { role: 'listitem' }, card(v))); });
          sec.appendChild(row);
        }
        box.appendChild(sec);
      });
      box.appendChild(el('p', { class: 'vid-note', text: t('vid_note') }));
    }
    draw();
    window.EDU.onLang(draw);
  }
  window.EDUVideos = { render: render, list: live };
})();
