/* Resume content per language: section headings and labels printed ON the resume (the "headings language"
   the user picks, independent of the UI language), the standard declaration line, action verbs and an
   example resume. The user's own text is never translated. */
window.APP_CONTENT = {
  en: {
    h: { summary: 'Summary', experience: 'Work Experience', internships: 'Internships', projects: 'Projects', education: 'Education', skills: 'Skills', certs: 'Certifications', languages: 'Languages Known', achievements: 'Achievements', personal: 'Personal Details', declaration: 'Declaration', job: 'Job Preferences' },
    l: { phone: 'Phone', email: 'Email', address: 'Address', links: 'Links', dob: 'Date of Birth', father: "Father's / Mother's Name", nationality: 'Nationality', notice: 'Notice Period', ctc_cur: 'Current CTC', ctc_exp: 'Expected CTC', present: 'Present', place: 'Place', date: 'Date', signature: 'Signature', cgpa: 'CGPA', tools: 'Tools', course: 'Course / Exam', board: 'Board / University', year: 'Year', marks: 'Marks', contact: 'Contact' },
    decl: 'I hereby declare that the information given above is true and correct to the best of my knowledge and belief.',
    verbs: ['Led', 'Built', 'Managed', 'Improved', 'Reduced', 'Increased', 'Launched', 'Designed', 'Analysed', 'Automated', 'Trained', 'Negotiated', 'Organised', 'Created', 'Delivered', 'Solved', 'Coordinated', 'Achieved', 'Planned', 'Saved'],
    sample: {
      name: 'Priya Sharma', title: 'Data Analyst', city: 'Pune, Maharashtra',
      summary: 'Data analyst with 2 years of experience in retail sales data. I turn Excel and SQL data into clear dashboards that help managers decide faster.',
      exp: [{ role: 'Data Analyst', org: 'Sahyadri Retail Pvt. Ltd.', place: 'Pune', start: 'Jul 2023', end: '', bullets: ['Built a weekly sales dashboard in Power BI used by 40 store managers', 'Cut monthly report time from 3 days to 4 hours by automating Excel work', 'Found ₹12 lakh of slow-moving stock and helped plan a clearance sale'] }],
      intern: [{ role: 'Business Analyst Intern', org: 'Konkan Foods', place: 'Mumbai', start: 'Jan 2023', end: 'Jun 2023', bullets: ['Cleaned 25,000 rows of distributor data and removed duplicate entries', 'Presented a pricing study to the sales head'] }],
      projects: [{ title: 'Kirana sales forecast', tech: 'Python, Excel', bullets: ['Predicted next-month sales for 5 kirana shops with 85% accuracy'] }],
      edu: [
        { degree: 'B.Com (Computer Applications)', inst: 'Fergusson College, Pune', board: 'Savitribai Phule Pune University', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'Class 12 (Commerce)', inst: 'Abhinav Junior College, Pune', board: 'Maharashtra State Board', year: '2020', score: '88', type: 'pct' },
        { degree: 'Class 10', inst: 'Kendriya Vidyalaya, Pune', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (basic), Data cleaning, Presentation',
      certs: [{ name: 'Google Data Analytics Certificate', issuer: 'Coursera', year: '2023' }],
      languages: 'English, Hindi, Marathi',
      achievements: ['College topper in Business Statistics (2022)', 'NSS volunteer: ran a 3-day digital literacy camp for 60 women']
    }
  },
  hi: {
    h: { summary: 'सारांश', experience: 'कार्य अनुभव', internships: 'इंटर्नशिप', projects: 'प्रोजेक्ट', education: 'शिक्षा', skills: 'कौशल', certs: 'प्रमाणपत्र', languages: 'भाषाओं का ज्ञान', achievements: 'उपलब्धियाँ', personal: 'व्यक्तिगत विवरण', declaration: 'घोषणा', job: 'नौकरी से जुड़ी जानकारी' },
    l: { phone: 'फ़ोन', email: 'ईमेल', address: 'पता', links: 'लिंक', dob: 'जन्म तिथि', father: 'पिता / माता का नाम', nationality: 'राष्ट्रीयता', notice: 'नोटिस अवधि', ctc_cur: 'वर्तमान CTC', ctc_exp: 'अपेक्षित CTC', present: 'अब तक', place: 'स्थान', date: 'दिनांक', signature: 'हस्ताक्षर', cgpa: 'CGPA', tools: 'टूल', course: 'कोर्स / परीक्षा', board: 'बोर्ड / विश्वविद्यालय', year: 'वर्ष', marks: 'अंक', contact: 'संपर्क' },
    decl: 'मैं घोषणा करता/करती हूँ कि ऊपर दी गई सारी जानकारी मेरी जानकारी और विश्वास के अनुसार सही और सत्य है।',
    verbs: ['नेतृत्व किया', 'बनाया', 'संभाला', 'सुधारा', 'कम किया', 'बढ़ाया', 'शुरू किया', 'डिज़ाइन किया', 'विश्लेषण किया', 'ऑटोमेट किया', 'प्रशिक्षण दिया', 'बातचीत से तय किया', 'आयोजित किया', 'तैयार किया', 'समय पर पूरा किया', 'हल किया', 'तालमेल बिठाया', 'हासिल किया', 'योजना बनाई', 'बचत की'],
    sample: {
      name: 'प्रिया शर्मा', title: 'डेटा एनालिस्ट', city: 'पुणे, महाराष्ट्र',
      summary: 'रिटेल बिक्री डेटा में 2 साल के अनुभव वाली डेटा एनालिस्ट। Excel और SQL के डेटा से साफ़ डैशबोर्ड बनाती हूँ, जिनसे मैनेजर जल्दी फ़ैसले ले पाते हैं।',
      exp: [{ role: 'डेटा एनालिस्ट', org: 'सह्याद्री रिटेल प्रा. लि.', place: 'पुणे', start: 'जुलाई 2023', end: '', bullets: ['Power BI में साप्ताहिक बिक्री डैशबोर्ड बनाया, जिसे 40 स्टोर मैनेजर इस्तेमाल करते हैं', 'Excel का काम ऑटोमेट करके मासिक रिपोर्ट का समय 3 दिन से घटाकर 4 घंटे किया', '₹12 लाख का धीमा बिकने वाला स्टॉक पहचाना और क्लियरेंस सेल की योजना में मदद की'] }],
      intern: [{ role: 'बिज़नेस एनालिस्ट इंटर्न', org: 'कोंकण फ़ूड्स', place: 'मुंबई', start: 'जनवरी 2023', end: 'जून 2023', bullets: ['वितरकों के डेटा की 25,000 पंक्तियाँ साफ़ कीं और दोहराई गई एंट्री हटाईं', 'सेल्स हेड के सामने क़ीमतों पर एक अध्ययन प्रस्तुत किया'] }],
      projects: [{ title: 'किराना बिक्री का अनुमान', tech: 'Python, Excel', bullets: ['5 किराना दुकानों की अगले महीने की बिक्री का 85% सटीक अनुमान लगाया'] }],
      edu: [
        { degree: 'B.Com (कंप्यूटर एप्लीकेशन)', inst: 'फ़र्ग्युसन कॉलेज, पुणे', board: 'सावित्रीबाई फुले पुणे विश्वविद्यालय', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'कक्षा 12 (वाणिज्य)', inst: 'अभिनव जूनियर कॉलेज, पुणे', board: 'महाराष्ट्र राज्य बोर्ड', year: '2020', score: '88', type: 'pct' },
        { degree: 'कक्षा 10', inst: 'केंद्रीय विद्यालय, पुणे', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (बेसिक), डेटा क्लीनिंग, प्रेज़ेंटेशन',
      certs: [{ name: 'Google Data Analytics सर्टिफ़िकेट', issuer: 'Coursera', year: '2023' }],
      languages: 'अंग्रेज़ी, हिंदी, मराठी',
      achievements: ['बिज़नेस स्टैटिस्टिक्स में कॉलेज टॉपर (2022)', 'NSS स्वयंसेवक: 60 महिलाओं के लिए 3 दिन का डिजिटल साक्षरता शिविर चलाया']
    }
  },
  bn: {
    h: { summary: 'সারসংক্ষেপ', experience: 'কাজের অভিজ্ঞতা', internships: 'ইন্টার্নশিপ', projects: 'প্রজেক্ট', education: 'শিক্ষাগত যোগ্যতা', skills: 'দক্ষতা', certs: 'সার্টিফিকেট', languages: 'জানা ভাষা', achievements: 'সাফল্য', personal: 'ব্যক্তিগত তথ্য', declaration: 'ঘোষণা', job: 'চাকরি সংক্রান্ত তথ্য' },
    l: { phone: 'ফোন', email: 'ইমেল', address: 'ঠিকানা', links: 'লিংক', dob: 'জন্ম তারিখ', father: 'বাবা / মায়ের নাম', nationality: 'জাতীয়তা', notice: 'নোটিস পিরিয়ড', ctc_cur: 'বর্তমান CTC', ctc_exp: 'প্রত্যাশিত CTC', present: 'এখন পর্যন্ত', place: 'স্থান', date: 'তারিখ', signature: 'স্বাক্ষর', cgpa: 'CGPA', tools: 'টুল', course: 'কোর্স / পরীক্ষা', board: 'বোর্ড / বিশ্ববিদ্যালয়', year: 'বছর', marks: 'নম্বর', contact: 'যোগাযোগ' },
    decl: 'আমি ঘোষণা করছি যে উপরে দেওয়া সমস্ত তথ্য আমার জ্ঞান ও বিশ্বাস অনুযায়ী সত্য ও সঠিক।',
    verbs: ['নেতৃত্ব দিয়েছি', 'তৈরি করেছি', 'পরিচালনা করেছি', 'উন্নত করেছি', 'কমিয়েছি', 'বাড়িয়েছি', 'চালু করেছি', 'ডিজাইন করেছি', 'বিশ্লেষণ করেছি', 'অটোমেট করেছি', 'প্রশিক্ষণ দিয়েছি', 'আলোচনা করে ঠিক করেছি', 'আয়োজন করেছি', 'বানিয়েছি', 'সময়ে শেষ করেছি', 'সমাধান করেছি', 'সমন্বয় করেছি', 'অর্জন করেছি', 'পরিকল্পনা করেছি', 'সাশ্রয় করেছি'],
    sample: {
      name: 'প্রিয়া শর্মা', title: 'ডেটা অ্যানালিস্ট', city: 'পুনে, মহারাষ্ট্র',
      summary: 'খুচরো বিক্রির ডেটায় 2 বছরের অভিজ্ঞতা সহ ডেটা অ্যানালিস্ট। Excel ও SQL-এর ডেটা থেকে পরিষ্কার ড্যাশবোর্ড বানাই, যাতে ম্যানেজাররা দ্রুত সিদ্ধান্ত নিতে পারেন।',
      exp: [{ role: 'ডেটা অ্যানালিস্ট', org: 'সহ্যাদ্রি রিটেল প্রা. লি.', place: 'পুনে', start: 'জুলাই 2023', end: '', bullets: ['Power BI-তে সাপ্তাহিক বিক্রির ড্যাশবোর্ড বানিয়েছি, যা 40 জন স্টোর ম্যানেজার ব্যবহার করেন', 'Excel-এর কাজ অটোমেট করে মাসিক রিপোর্টের সময় 3 দিন থেকে 4 ঘণ্টায় নামিয়েছি', '₹12 লাখের ধীরে বিক্রি হওয়া স্টক খুঁজে ক্লিয়ারেন্স সেলের পরিকল্পনায় সাহায্য করেছি'] }],
      intern: [{ role: 'বিজনেস অ্যানালিস্ট ইন্টার্ন', org: 'কোঙ্কণ ফুডস', place: 'মুম্বই', start: 'জানুয়ারি 2023', end: 'জুন 2023', bullets: ['ডিস্ট্রিবিউটরদের ডেটার 25,000 সারি পরিষ্কার করে ডুপ্লিকেট এন্ট্রি সরিয়েছি', 'সেলস হেডের সামনে দাম নিয়ে একটি সমীক্ষা পেশ করেছি'] }],
      projects: [{ title: 'মুদি দোকানের বিক্রির পূর্বাভাস', tech: 'Python, Excel', bullets: ['5টি মুদি দোকানের পরের মাসের বিক্রি 85% নির্ভুলভাবে অনুমান করেছি'] }],
      edu: [
        { degree: 'B.Com (কম্পিউটার অ্যাপ্লিকেশন)', inst: 'ফার্গুসন কলেজ, পুনে', board: 'সাবিত্রীবাই ফুলে পুনে বিশ্ববিদ্যালয়', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'দ্বাদশ শ্রেণি (বাণিজ্য)', inst: 'অভিনব জুনিয়র কলেজ, পুনে', board: 'মহারাষ্ট্র রাজ্য বোর্ড', year: '2020', score: '88', type: 'pct' },
        { degree: 'দশম শ্রেণি', inst: 'কেন্দ্রীয় বিদ্যালয়, পুনে', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (প্রাথমিক), ডেটা ক্লিনিং, প্রেজেন্টেশন',
      certs: [{ name: 'Google Data Analytics সার্টিফিকেট', issuer: 'Coursera', year: '2023' }],
      languages: 'ইংরেজি, হিন্দি, মারাঠি',
      achievements: ['বিজনেস স্ট্যাটিস্টিক্সে কলেজে প্রথম (2022)', 'NSS স্বেচ্ছাসেবক: 60 জন মহিলার জন্য 3 দিনের ডিজিটাল সাক্ষরতা শিবির চালিয়েছি']
    }
  },
  mr: {
    h: { summary: 'सारांश', experience: 'कामाचा अनुभव', internships: 'इंटर्नशिप', projects: 'प्रोजेक्ट', education: 'शिक्षण', skills: 'कौशल्ये', certs: 'प्रमाणपत्रे', languages: 'अवगत भाषा', achievements: 'उपलब्धी', personal: 'वैयक्तिक माहिती', declaration: 'घोषणा', job: 'नोकरीसंबंधी माहिती' },
    l: { phone: 'फोन', email: 'ईमेल', address: 'पत्ता', links: 'लिंक', dob: 'जन्मतारीख', father: 'वडिलांचे / आईचे नाव', nationality: 'राष्ट्रीयत्व', notice: 'नोटीस कालावधी', ctc_cur: 'सध्याचा CTC', ctc_exp: 'अपेक्षित CTC', present: 'आजपर्यंत', place: 'ठिकाण', date: 'दिनांक', signature: 'सही', cgpa: 'CGPA', tools: 'टूल्स', course: 'कोर्स / परीक्षा', board: 'बोर्ड / विद्यापीठ', year: 'वर्ष', marks: 'गुण', contact: 'संपर्क' },
    decl: 'मी याद्वारे घोषित करतो/करते की वर दिलेली सर्व माहिती माझ्या माहितीप्रमाणे आणि विश्वासाप्रमाणे खरी व अचूक आहे.',
    verbs: ['नेतृत्व केले', 'तयार केले', 'सांभाळले', 'सुधारले', 'कमी केले', 'वाढवले', 'सुरू केले', 'डिझाइन केले', 'विश्लेषण केले', 'ऑटोमेट केले', 'प्रशिक्षण दिले', 'वाटाघाटी केल्या', 'आयोजन केले', 'बनवले', 'वेळेत पूर्ण केले', 'सोडवले', 'समन्वय साधला', 'साध्य केले', 'नियोजन केले', 'बचत केली'],
    sample: {
      name: 'प्रिया शर्मा', title: 'डेटा ॲनालिस्ट', city: 'पुणे, महाराष्ट्र',
      summary: 'रिटेल विक्री डेटामध्ये 2 वर्षांचा अनुभव असलेली डेटा ॲनालिस्ट. Excel आणि SQL मधील डेटामधून स्पष्ट डॅशबोर्ड बनवते, ज्यामुळे मॅनेजर लवकर निर्णय घेतात.',
      exp: [{ role: 'डेटा ॲनालिस्ट', org: 'सह्याद्री रिटेल प्रा. लि.', place: 'पुणे', start: 'जुलै 2023', end: '', bullets: ['Power BI मध्ये साप्ताहिक विक्री डॅशबोर्ड तयार केला, जो 40 स्टोअर मॅनेजर वापरतात', 'Excel चे काम ऑटोमेट करून मासिक अहवालाचा वेळ 3 दिवसांवरून 4 तासांवर आणला', '₹12 लाखांचा हळू विकला जाणारा माल शोधला आणि क्लिअरन्स सेलच्या नियोजनात मदत केली'] }],
      intern: [{ role: 'बिझनेस ॲनालिस्ट इंटर्न', org: 'कोकण फूड्स', place: 'मुंबई', start: 'जानेवारी 2023', end: 'जून 2023', bullets: ['वितरकांच्या डेटाच्या 25,000 ओळी साफ केल्या आणि दुहेरी नोंदी काढल्या', 'सेल्स हेडसमोर किमतींवरील अभ्यास सादर केला'] }],
      projects: [{ title: 'किराणा विक्रीचा अंदाज', tech: 'Python, Excel', bullets: ['5 किराणा दुकानांच्या पुढच्या महिन्याच्या विक्रीचा 85% अचूक अंदाज लावला'] }],
      edu: [
        { degree: 'B.Com (कॉम्प्युटर ॲप्लिकेशन्स)', inst: 'फर्ग्युसन कॉलेज, पुणे', board: 'सावित्रीबाई फुले पुणे विद्यापीठ', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'इयत्ता 12 वी (वाणिज्य)', inst: 'अभिनव ज्युनिअर कॉलेज, पुणे', board: 'महाराष्ट्र राज्य मंडळ', year: '2020', score: '88', type: 'pct' },
        { degree: 'इयत्ता 10 वी', inst: 'केंद्रीय विद्यालय, पुणे', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (बेसिक), डेटा क्लीनिंग, प्रेझेंटेशन',
      certs: [{ name: 'Google Data Analytics प्रमाणपत्र', issuer: 'Coursera', year: '2023' }],
      languages: 'इंग्रजी, हिंदी, मराठी',
      achievements: ['बिझनेस स्टॅटिस्टिक्समध्ये कॉलेजमध्ये प्रथम (2022)', 'NSS स्वयंसेवक: 60 महिलांसाठी 3 दिवसांचे डिजिटल साक्षरता शिबिर घेतले']
    }
  },
  gu: {
    h: { summary: 'સારાંશ', experience: 'કામનો અનુભવ', internships: 'ઇન્ટર્નશિપ', projects: 'પ્રોજેક્ટ', education: 'શિક્ષણ', skills: 'કૌશલ્યો', certs: 'પ્રમાણપત્રો', languages: 'જાણીતી ભાષાઓ', achievements: 'સિદ્ધિઓ', personal: 'વ્યક્તિગત વિગતો', declaration: 'ઘોષણા', job: 'નોકરી સંબંધિત વિગતો' },
    l: { phone: 'ફોન', email: 'ઇમેઇલ', address: 'સરનામું', links: 'લિંક', dob: 'જન્મ તારીખ', father: 'પિતા / માતાનું નામ', nationality: 'રાષ્ટ્રીયતા', notice: 'નોટિસ પિરિયડ', ctc_cur: 'હાલનો CTC', ctc_exp: 'અપેક્ષિત CTC', present: 'અત્યાર સુધી', place: 'સ્થળ', date: 'તારીખ', signature: 'સહી', cgpa: 'CGPA', tools: 'ટૂલ્સ', course: 'કોર્સ / પરીક્ષા', board: 'બોર્ડ / યુનિવર્સિટી', year: 'વર્ષ', marks: 'ગુણ', contact: 'સંપર્ક' },
    decl: 'હું જાહેર કરું છું કે ઉપર આપેલી બધી માહિતી મારી જાણ અને વિશ્વાસ મુજબ સાચી અને યોગ્ય છે.',
    verbs: ['નેતૃત્વ કર્યું', 'બનાવ્યું', 'સંભાળ્યું', 'સુધાર્યું', 'ઘટાડ્યું', 'વધાર્યું', 'શરૂ કર્યું', 'ડિઝાઇન કર્યું', 'વિશ્લેષણ કર્યું', 'ઑટોમેટ કર્યું', 'તાલીમ આપી', 'વાટાઘાટ કરી', 'આયોજન કર્યું', 'તૈયાર કર્યું', 'સમયસર પૂરું કર્યું', 'ઉકેલ્યું', 'સંકલન કર્યું', 'હાંસલ કર્યું', 'યોજના બનાવી', 'બચત કરી'],
    sample: {
      name: 'પ્રિયા શર્મા', title: 'ડેટા એનાલિસ્ટ', city: 'પુણે, મહારાષ્ટ્ર',
      summary: 'રિટેલ વેચાણ ડેટામાં 2 વર્ષના અનુભવ સાથે ડેટા એનાલિસ્ટ. Excel અને SQLના ડેટામાંથી સ્પષ્ટ ડેશબોર્ડ બનાવું છું, જેથી મેનેજર ઝડપથી નિર્ણય લઈ શકે.',
      exp: [{ role: 'ડેટા એનાલિસ્ટ', org: 'સહ્યાદ્રિ રિટેલ પ્રા. લિ.', place: 'પુણે', start: 'જુલાઈ 2023', end: '', bullets: ['Power BIમાં સાપ્તાહિક વેચાણ ડેશબોર્ડ બનાવ્યું, જે 40 સ્ટોર મેનેજર વાપરે છે', 'Excelનું કામ ઑટોમેટ કરીને માસિક રિપોર્ટનો સમય 3 દિવસથી ઘટાડીને 4 કલાક કર્યો', '₹12 લાખનો ધીમે વેચાતો સ્ટોક શોધ્યો અને ક્લિયરન્સ સેલની યોજનામાં મદદ કરી'] }],
      intern: [{ role: 'બિઝનેસ એનાલિસ્ટ ઇન્ટર્ન', org: 'કોંકણ ફૂડ્સ', place: 'મુંબઈ', start: 'જાન્યુઆરી 2023', end: 'જૂન 2023', bullets: ['વિતરકોના ડેટાની 25,000 હરોળ સાફ કરી અને ડુપ્લિકેટ એન્ટ્રી દૂર કરી', 'સેલ્સ હેડ સામે કિંમતો પરનો અભ્યાસ રજૂ કર્યો'] }],
      projects: [{ title: 'કરિયાણા વેચાણનો અંદાજ', tech: 'Python, Excel', bullets: ['5 કરિયાણા દુકાનોના આવતા મહિનાના વેચાણનો 85% સચોટ અંદાજ કાઢ્યો'] }],
      edu: [
        { degree: 'B.Com (કમ્પ્યુટર એપ્લિકેશન્સ)', inst: 'ફર્ગ્યુસન કૉલેજ, પુણે', board: 'સાવિત્રીબાઈ ફુલે પુણે યુનિવર્સિટી', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'ધોરણ 12 (કૉમર્સ)', inst: 'અભિનવ જુનિયર કૉલેજ, પુણે', board: 'મહારાષ્ટ્ર રાજ્ય બોર્ડ', year: '2020', score: '88', type: 'pct' },
        { degree: 'ધોરણ 10', inst: 'કેન્દ્રીય વિદ્યાલય, પુણે', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (બેઝિક), ડેટા ક્લીનિંગ, પ્રેઝન્ટેશન',
      certs: [{ name: 'Google Data Analytics પ્રમાણપત્ર', issuer: 'Coursera', year: '2023' }],
      languages: 'અંગ્રેજી, હિન્દી, મરાઠી',
      achievements: ['બિઝનેસ સ્ટેટિસ્ટિક્સમાં કૉલેજ ટૉપર (2022)', 'NSS સ્વયંસેવક: 60 મહિલાઓ માટે 3 દિવસનો ડિજિટલ સાક્ષરતા કેમ્પ ચલાવ્યો']
    }
  },
  pa: {
    h: { summary: 'ਸਾਰ', experience: 'ਕੰਮ ਦਾ ਤਜਰਬਾ', internships: 'ਇੰਟਰਨਸ਼ਿਪ', projects: 'ਪ੍ਰੋਜੈਕਟ', education: 'ਸਿੱਖਿਆ', skills: 'ਹੁਨਰ', certs: 'ਸਰਟੀਫ਼ਿਕੇਟ', languages: 'ਆਉਂਦੀਆਂ ਭਾਸ਼ਾਵਾਂ', achievements: 'ਪ੍ਰਾਪਤੀਆਂ', personal: 'ਨਿੱਜੀ ਵੇਰਵੇ', declaration: 'ਘੋਸ਼ਣਾ', job: 'ਨੌਕਰੀ ਨਾਲ ਜੁੜੀ ਜਾਣਕਾਰੀ' },
    l: { phone: 'ਫ਼ੋਨ', email: 'ਈਮੇਲ', address: 'ਪਤਾ', links: 'ਲਿੰਕ', dob: 'ਜਨਮ ਮਿਤੀ', father: 'ਪਿਤਾ / ਮਾਤਾ ਦਾ ਨਾਮ', nationality: 'ਕੌਮੀਅਤ', notice: 'ਨੋਟਿਸ ਮਿਆਦ', ctc_cur: 'ਮੌਜੂਦਾ CTC', ctc_exp: 'ਉਮੀਦ ਕੀਤਾ CTC', present: 'ਹੁਣ ਤੱਕ', place: 'ਥਾਂ', date: 'ਮਿਤੀ', signature: 'ਦਸਤਖ਼ਤ', cgpa: 'CGPA', tools: 'ਟੂਲ', course: 'ਕੋਰਸ / ਪ੍ਰੀਖਿਆ', board: 'ਬੋਰਡ / ਯੂਨੀਵਰਸਿਟੀ', year: 'ਸਾਲ', marks: 'ਅੰਕ', contact: 'ਸੰਪਰਕ' },
    decl: 'ਮੈਂ ਘੋਸ਼ਣਾ ਕਰਦਾ/ਕਰਦੀ ਹਾਂ ਕਿ ਉੱਪਰ ਦਿੱਤੀ ਸਾਰੀ ਜਾਣਕਾਰੀ ਮੇਰੀ ਜਾਣਕਾਰੀ ਅਤੇ ਵਿਸ਼ਵਾਸ ਅਨੁਸਾਰ ਸੱਚੀ ਅਤੇ ਸਹੀ ਹੈ।',
    verbs: ['ਅਗਵਾਈ ਕੀਤੀ', 'ਬਣਾਇਆ', 'ਸੰਭਾਲਿਆ', 'ਸੁਧਾਰਿਆ', 'ਘਟਾਇਆ', 'ਵਧਾਇਆ', 'ਸ਼ੁਰੂ ਕੀਤਾ', 'ਡਿਜ਼ਾਈਨ ਕੀਤਾ', 'ਵਿਸ਼ਲੇਸ਼ਣ ਕੀਤਾ', 'ਆਟੋਮੇਟ ਕੀਤਾ', 'ਸਿਖਲਾਈ ਦਿੱਤੀ', 'ਗੱਲਬਾਤ ਨਾਲ ਤੈਅ ਕੀਤਾ', 'ਪ੍ਰਬੰਧ ਕੀਤਾ', 'ਤਿਆਰ ਕੀਤਾ', 'ਸਮੇਂ ਸਿਰ ਪੂਰਾ ਕੀਤਾ', 'ਹੱਲ ਕੀਤਾ', 'ਤਾਲਮੇਲ ਕੀਤਾ', 'ਹਾਸਲ ਕੀਤਾ', 'ਯੋਜਨਾ ਬਣਾਈ', 'ਬੱਚਤ ਕੀਤੀ'],
    sample: {
      name: 'ਪ੍ਰਿਆ ਸ਼ਰਮਾ', title: 'ਡਾਟਾ ਐਨਾਲਿਸਟ', city: 'ਪੁਣੇ, ਮਹਾਰਾਸ਼ਟਰ',
      summary: 'ਰਿਟੇਲ ਵਿਕਰੀ ਡਾਟਾ ਵਿੱਚ 2 ਸਾਲਾਂ ਦੇ ਤਜਰਬੇ ਵਾਲੀ ਡਾਟਾ ਐਨਾਲਿਸਟ। Excel ਅਤੇ SQL ਦੇ ਡਾਟਾ ਤੋਂ ਸਾਫ਼ ਡੈਸ਼ਬੋਰਡ ਬਣਾਉਂਦੀ ਹਾਂ, ਜਿਨ੍ਹਾਂ ਨਾਲ ਮੈਨੇਜਰ ਛੇਤੀ ਫ਼ੈਸਲੇ ਲੈਂਦੇ ਹਨ।',
      exp: [{ role: 'ਡਾਟਾ ਐਨਾਲਿਸਟ', org: 'ਸਹਿਆਦਰੀ ਰਿਟੇਲ ਪ੍ਰਾ. ਲਿ.', place: 'ਪੁਣੇ', start: 'ਜੁਲਾਈ 2023', end: '', bullets: ['Power BI ਵਿੱਚ ਹਫ਼ਤਾਵਾਰੀ ਵਿਕਰੀ ਡੈਸ਼ਬੋਰਡ ਬਣਾਇਆ, ਜਿਸਨੂੰ 40 ਸਟੋਰ ਮੈਨੇਜਰ ਵਰਤਦੇ ਹਨ', 'Excel ਦਾ ਕੰਮ ਆਟੋਮੇਟ ਕਰਕੇ ਮਹੀਨਾਵਾਰ ਰਿਪੋਰਟ ਦਾ ਸਮਾਂ 3 ਦਿਨਾਂ ਤੋਂ ਘਟਾ ਕੇ 4 ਘੰਟੇ ਕੀਤਾ', '₹12 ਲੱਖ ਦਾ ਹੌਲੀ ਵਿਕਣ ਵਾਲਾ ਸਟਾਕ ਲੱਭਿਆ ਅਤੇ ਕਲੀਅਰੈਂਸ ਸੇਲ ਦੀ ਯੋਜਨਾ ਵਿੱਚ ਮਦਦ ਕੀਤੀ'] }],
      intern: [{ role: 'ਬਿਜ਼ਨਸ ਐਨਾਲਿਸਟ ਇੰਟਰਨ', org: 'ਕੋਂਕਣ ਫ਼ੂਡਜ਼', place: 'ਮੁੰਬਈ', start: 'ਜਨਵਰੀ 2023', end: 'ਜੂਨ 2023', bullets: ['ਵਿਤਰਕਾਂ ਦੇ ਡਾਟਾ ਦੀਆਂ 25,000 ਕਤਾਰਾਂ ਸਾਫ਼ ਕੀਤੀਆਂ ਅਤੇ ਦੁਹਰਾਈਆਂ ਐਂਟਰੀਆਂ ਹਟਾਈਆਂ', 'ਸੇਲਜ਼ ਹੈੱਡ ਸਾਹਮਣੇ ਕੀਮਤਾਂ ਬਾਰੇ ਅਧਿਐਨ ਪੇਸ਼ ਕੀਤਾ'] }],
      projects: [{ title: 'ਕਰਿਆਨਾ ਵਿਕਰੀ ਦਾ ਅਨੁਮਾਨ', tech: 'Python, Excel', bullets: ['5 ਕਰਿਆਨਾ ਦੁਕਾਨਾਂ ਦੀ ਅਗਲੇ ਮਹੀਨੇ ਦੀ ਵਿਕਰੀ ਦਾ 85% ਸਹੀ ਅਨੁਮਾਨ ਲਾਇਆ'] }],
      edu: [
        { degree: 'B.Com (ਕੰਪਿਊਟਰ ਐਪਲੀਕੇਸ਼ਨਜ਼)', inst: 'ਫਰਗੂਸਨ ਕਾਲਜ, ਪੁਣੇ', board: 'ਸਾਵਿਤਰੀਬਾਈ ਫੁਲੇ ਪੁਣੇ ਯੂਨੀਵਰਸਿਟੀ', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'ਬਾਰ੍ਹਵੀਂ (ਕਾਮਰਸ)', inst: 'ਅਭਿਨਵ ਜੂਨੀਅਰ ਕਾਲਜ, ਪੁਣੇ', board: 'ਮਹਾਰਾਸ਼ਟਰ ਰਾਜ ਬੋਰਡ', year: '2020', score: '88', type: 'pct' },
        { degree: 'ਦਸਵੀਂ', inst: 'ਕੇਂਦਰੀ ਵਿਦਿਆਲਾ, ਪੁਣੇ', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (ਮੁੱਢਲਾ), ਡਾਟਾ ਕਲੀਨਿੰਗ, ਪ੍ਰੈਜ਼ੈਂਟੇਸ਼ਨ',
      certs: [{ name: 'Google Data Analytics ਸਰਟੀਫ਼ਿਕੇਟ', issuer: 'Coursera', year: '2023' }],
      languages: 'ਅੰਗਰੇਜ਼ੀ, ਹਿੰਦੀ, ਮਰਾਠੀ',
      achievements: ['ਬਿਜ਼ਨਸ ਸਟੈਟਿਸਟਿਕਸ ਵਿੱਚ ਕਾਲਜ ਟਾਪਰ (2022)', 'NSS ਵਲੰਟੀਅਰ: 60 ਔਰਤਾਂ ਲਈ 3 ਦਿਨਾਂ ਦਾ ਡਿਜੀਟਲ ਸਾਖਰਤਾ ਕੈਂਪ ਚਲਾਇਆ']
    }
  },
  or: {
    h: { summary: 'ସାରାଂଶ', experience: 'କାମର ଅଭିଜ୍ଞତା', internships: 'ଇଣ୍ଟର୍ନସିପ୍', projects: 'ପ୍ରୋଜେକ୍ଟ', education: 'ଶିକ୍ଷା', skills: 'ଦକ୍ଷତା', certs: 'ପ୍ରମାଣପତ୍ର', languages: 'ଜଣାଥିବା ଭାଷା', achievements: 'ସଫଳତା', personal: 'ବ୍ୟକ୍ତିଗତ ବିବରଣୀ', declaration: 'ଘୋଷଣା', job: 'ଚାକିରି ସମ୍ବନ୍ଧୀୟ ତଥ୍ୟ' },
    l: { phone: 'ଫୋନ୍', email: 'ଇମେଲ୍', address: 'ଠିକଣା', links: 'ଲିଙ୍କ', dob: 'ଜନ୍ମ ତାରିଖ', father: 'ପିତା / ମାତାଙ୍କ ନାମ', nationality: 'ଜାତୀୟତା', notice: 'ନୋଟିସ୍ ଅବଧି', ctc_cur: 'ବର୍ତ୍ତମାନର CTC', ctc_exp: 'ଆଶା କରାଯାଉଥିବା CTC', present: 'ଏବେ ପର୍ଯ୍ୟନ୍ତ', place: 'ସ୍ଥାନ', date: 'ତାରିଖ', signature: 'ଦସ୍ତଖତ', cgpa: 'CGPA', tools: 'ଟୁଲ୍', course: 'କୋର୍ସ / ପରୀକ୍ଷା', board: 'ବୋର୍ଡ / ବିଶ୍ୱବିଦ୍ୟାଳୟ', year: 'ବର୍ଷ', marks: 'ନମ୍ବର', contact: 'ଯୋଗାଯୋଗ' },
    decl: 'ମୁଁ ଘୋଷଣା କରୁଛି ଯେ ଉପରେ ଦିଆଯାଇଥିବା ସମସ୍ତ ତଥ୍ୟ ମୋର ଜ୍ଞାନ ଓ ବିଶ୍ୱାସ ଅନୁସାରେ ସତ୍ୟ ଓ ଠିକ୍।',
    verbs: ['ନେତୃତ୍ୱ ନେଲି', 'ତିଆରି କଲି', 'ପରିଚାଳନା କଲି', 'ଉନ୍ନତ କଲି', 'କମାଇଲି', 'ବଢ଼ାଇଲି', 'ଆରମ୍ଭ କଲି', 'ଡିଜାଇନ୍ କଲି', 'ବିଶ୍ଳେଷଣ କଲି', 'ଅଟୋମେଟ୍ କଲି', 'ତାଲିମ ଦେଲି', 'ଆଲୋଚନା କରି ସ୍ଥିର କଲି', 'ଆୟୋଜନ କଲି', 'ପ୍ରସ୍ତୁତ କଲି', 'ସମୟରେ ଶେଷ କଲି', 'ସମାଧାନ କଲି', 'ସମନ୍ୱୟ କଲି', 'ହାସଲ କଲି', 'ଯୋଜନା କଲି', 'ସଞ୍ଚୟ କଲି'],
    sample: {
      name: 'ପ୍ରିୟା ଶର୍ମା', title: 'ଡାଟା ଆନାଲିଷ୍ଟ', city: 'ପୁଣେ, ମହାରାଷ୍ଟ୍ର',
      summary: 'ଖୁଚୁରା ବିକ୍ରି ଡାଟାରେ 2 ବର୍ଷର ଅଭିଜ୍ଞତା ଥିବା ଡାଟା ଆନାଲିଷ୍ଟ। Excel ଓ SQL ଡାଟାରୁ ସ୍ପଷ୍ଟ ଡ୍ୟାସବୋର୍ଡ ତିଆରି କରେ, ଯାହା ମ୍ୟାନେଜରମାନଙ୍କୁ ଶୀଘ୍ର ନିଷ୍ପତ୍ତି ନେବାରେ ସାହାଯ୍ୟ କରେ।',
      exp: [{ role: 'ଡାଟା ଆନାଲିଷ୍ଟ', org: 'ସହ୍ୟାଦ୍ରି ରିଟେଲ ପ୍ରା. ଲି.', place: 'ପୁଣେ', start: 'ଜୁଲାଇ 2023', end: '', bullets: ['Power BI ରେ ସାପ୍ତାହିକ ବିକ୍ରି ଡ୍ୟାସବୋର୍ଡ ତିଆରି କଲି, ଯାହାକୁ 40 ଜଣ ଷ୍ଟୋର୍ ମ୍ୟାନେଜର ବ୍ୟବହାର କରନ୍ତି', 'Excel କାମ ଅଟୋମେଟ୍ କରି ମାସିକ ରିପୋର୍ଟ ସମୟ 3 ଦିନରୁ 4 ଘଣ୍ଟାକୁ କମାଇଲି', '₹12 ଲକ୍ଷର ଧୀରେ ବିକ୍ରି ହେଉଥିବା ଷ୍ଟକ୍ ଖୋଜି କ୍ଲିୟରାନ୍ସ ସେଲ୍ ଯୋଜନାରେ ସାହାଯ୍ୟ କଲି'] }],
      intern: [{ role: 'ବିଜନେସ୍ ଆନାଲିଷ୍ଟ ଇଣ୍ଟର୍ନ', org: 'କୋଙ୍କଣ ଫୁଡ୍ସ', place: 'ମୁମ୍ବାଇ', start: 'ଜାନୁଆରୀ 2023', end: 'ଜୁନ୍ 2023', bullets: ['ବିତରକଙ୍କ ଡାଟାର 25,000 ଧାଡ଼ି ସଫା କରି ଦୋହରା ଏଣ୍ଟ୍ରି ହଟାଇଲି', 'ସେଲ୍ସ ହେଡ୍‌ଙ୍କ ଆଗରେ ଦାମ ଉପରେ ଏକ ଅଧ୍ୟୟନ ଉପସ୍ଥାପନ କଲି'] }],
      projects: [{ title: 'କିରାଣା ବିକ୍ରିର ପୂର୍ବାନୁମାନ', tech: 'Python, Excel', bullets: ['5ଟି କିରାଣା ଦୋକାନର ପରବର୍ତ୍ତୀ ମାସର ବିକ୍ରି 85% ସଠିକ୍ ଭାବେ ଅନୁମାନ କଲି'] }],
      edu: [
        { degree: 'B.Com (କମ୍ପ୍ୟୁଟର ଆପ୍ଲିକେସନ୍)', inst: 'ଫର୍ଗୁସନ୍ କଲେଜ, ପୁଣେ', board: 'ସାବିତ୍ରୀବାଈ ଫୁଲେ ପୁଣେ ବିଶ୍ୱବିଦ୍ୟାଳୟ', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'ଦ୍ୱାଦଶ ଶ୍ରେଣୀ (ବାଣିଜ୍ୟ)', inst: 'ଅଭିନବ ଜୁନିଅର କଲେଜ, ପୁଣେ', board: 'ମହାରାଷ୍ଟ୍ର ରାଜ୍ୟ ବୋର୍ଡ', year: '2020', score: '88', type: 'pct' },
        { degree: 'ଦଶମ ଶ୍ରେଣୀ', inst: 'କେନ୍ଦ୍ରୀୟ ବିଦ୍ୟାଳୟ, ପୁଣେ', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (ମୌଳିକ), ଡାଟା କ୍ଲିନିଂ, ପ୍ରେଜେଣ୍ଟେସନ୍',
      certs: [{ name: 'Google Data Analytics ପ୍ରମାଣପତ୍ର', issuer: 'Coursera', year: '2023' }],
      languages: 'ଇଂରାଜୀ, ହିନ୍ଦୀ, ମରାଠୀ',
      achievements: ['ବିଜନେସ୍ ଷ୍ଟାଟିଷ୍ଟିକ୍ସରେ କଲେଜ ଟପର୍ (2022)', 'NSS ସ୍ୱେଚ୍ଛାସେବୀ: 60 ଜଣ ମହିଳାଙ୍କ ପାଇଁ 3 ଦିନର ଡିଜିଟାଲ୍ ସାକ୍ଷରତା ଶିବିର ଚଳାଇଲି']
    }
  },
  ta: {
    h: { summary: 'சுருக்கம்', experience: 'பணி அனுபவம்', internships: 'இன்டர்ன்ஷிப்', projects: 'திட்டங்கள்', education: 'கல்வி', skills: 'திறன்கள்', certs: 'சான்றிதழ்கள்', languages: 'தெரிந்த மொழிகள்', achievements: 'சாதனைகள்', personal: 'தனிப்பட்ட விவரங்கள்', declaration: 'உறுதிமொழி', job: 'பணி தொடர்பான விவரங்கள்' },
    l: { phone: 'தொலைபேசி', email: 'மின்னஞ்சல்', address: 'முகவரி', links: 'இணைப்புகள்', dob: 'பிறந்த தேதி', father: 'தந்தை / தாய் பெயர்', nationality: 'தேசியம்', notice: 'நோட்டீஸ் காலம்', ctc_cur: 'தற்போதைய CTC', ctc_exp: 'எதிர்பார்க்கும் CTC', present: 'தற்போது வரை', place: 'இடம்', date: 'தேதி', signature: 'கையொப்பம்', cgpa: 'CGPA', tools: 'கருவிகள்', course: 'படிப்பு / தேர்வு', board: 'வாரியம் / பல்கலைக்கழகம்', year: 'ஆண்டு', marks: 'மதிப்பெண்', contact: 'தொடர்பு' },
    decl: 'மேலே கொடுக்கப்பட்ட தகவல்கள் அனைத்தும் எனக்குத் தெரிந்தவரை உண்மையானவை மற்றும் சரியானவை என்று உறுதியளிக்கிறேன்.',
    verbs: ['வழிநடத்தினேன்', 'உருவாக்கினேன்', 'நிர்வகித்தேன்', 'மேம்படுத்தினேன்', 'குறைத்தேன்', 'அதிகரித்தேன்', 'தொடங்கினேன்', 'வடிவமைத்தேன்', 'பகுப்பாய்வு செய்தேன்', 'தானியக்கமாக்கினேன்', 'பயிற்சி அளித்தேன்', 'பேச்சுவார்த்தை நடத்தினேன்', 'ஏற்பாடு செய்தேன்', 'தயாரித்தேன்', 'சரியான நேரத்தில் முடித்தேன்', 'தீர்த்தேன்', 'ஒருங்கிணைத்தேன்', 'அடைந்தேன்', 'திட்டமிட்டேன்', 'சேமித்தேன்'],
    sample: {
      name: 'பிரியா சர்மா', title: 'டேட்டா அனலிஸ்ட்', city: 'புனே, மகாராஷ்டிரா',
      summary: 'சில்லறை விற்பனை டேட்டாவில் 2 ஆண்டு அனுபவம் உள்ள டேட்டா அனலிஸ்ட். Excel, SQL டேட்டாவிலிருந்து தெளிவான டாஷ்போர்டுகளை உருவாக்குகிறேன்; இதனால் மேலாளர்கள் விரைவாக முடிவெடுக்கிறார்கள்.',
      exp: [{ role: 'டேட்டா அனலிஸ்ட்', org: 'சஹ்யாத்ரி ரீடெயில் பி. லிட்.', place: 'புனே', start: 'ஜூலை 2023', end: '', bullets: ['40 கடை மேலாளர்கள் பயன்படுத்தும் வாராந்திர விற்பனை டாஷ்போர்டை Power BI-இல் உருவாக்கினேன்', 'Excel வேலையைத் தானியக்கமாக்கி மாத அறிக்கை நேரத்தை 3 நாட்களிலிருந்து 4 மணி நேரமாகக் குறைத்தேன்', '₹12 லட்சம் மதிப்புள்ள மெதுவாக விற்கும் சரக்கைக் கண்டறிந்து தள்ளுபடி விற்பனைக்குத் திட்டமிட உதவினேன்'] }],
      intern: [{ role: 'பிசினஸ் அனலிஸ்ட் இன்டர்ன்', org: 'கொங்கண் ஃபுட்ஸ்', place: 'மும்பை', start: 'ஜனவரி 2023', end: 'ஜூன் 2023', bullets: ['விநியோகஸ்தர் டேட்டாவின் 25,000 வரிசைகளைச் சுத்தம் செய்து நகல் பதிவுகளை நீக்கினேன்', 'விற்பனைத் தலைவரிடம் விலை பற்றிய ஆய்வை வழங்கினேன்'] }],
      projects: [{ title: 'மளிகைக் கடை விற்பனை முன்கணிப்பு', tech: 'Python, Excel', bullets: ['5 மளிகைக் கடைகளின் அடுத்த மாத விற்பனையை 85% துல்லியமாகக் கணித்தேன்'] }],
      edu: [
        { degree: 'B.Com (கணினிப் பயன்பாடுகள்)', inst: 'ஃபெர்கூசன் கல்லூரி, புனே', board: 'சாவித்ரிபாய் புலே புனே பல்கலைக்கழகம்', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: '12ஆம் வகுப்பு (வணிகவியல்)', inst: 'அபினவ் ஜூனியர் கல்லூரி, புனே', board: 'மகாராஷ்டிர மாநில வாரியம்', year: '2020', score: '88', type: 'pct' },
        { degree: '10ஆம் வகுப்பு', inst: 'கேந்திரிய வித்யாலயா, புனே', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (அடிப்படை), டேட்டா சுத்திகரிப்பு, விளக்கக்காட்சி',
      certs: [{ name: 'Google Data Analytics சான்றிதழ்', issuer: 'Coursera', year: '2023' }],
      languages: 'ஆங்கிலம், இந்தி, மராத்தி',
      achievements: ['வணிகப் புள்ளியியலில் கல்லூரியில் முதலிடம் (2022)', 'NSS தன்னார்வலர்: 60 பெண்களுக்கு 3 நாள் டிஜிட்டல் எழுத்தறிவு முகாம் நடத்தினேன்']
    }
  },
  te: {
    h: { summary: 'సారాంశం', experience: 'పని అనుభవం', internships: 'ఇంటర్న్‌షిప్‌లు', projects: 'ప్రాజెక్టులు', education: 'విద్యార్హతలు', skills: 'నైపుణ్యాలు', certs: 'సర్టిఫికెట్లు', languages: 'తెలిసిన భాషలు', achievements: 'విజయాలు', personal: 'వ్యక్తిగత వివరాలు', declaration: 'ప్రకటన', job: 'ఉద్యోగ సంబంధిత వివరాలు' },
    l: { phone: 'ఫోన్', email: 'ఈమెయిల్', address: 'చిరునామా', links: 'లింకులు', dob: 'పుట్టిన తేదీ', father: 'తండ్రి / తల్లి పేరు', nationality: 'జాతీయత', notice: 'నోటీసు వ్యవధి', ctc_cur: 'ప్రస్తుత CTC', ctc_exp: 'ఆశించే CTC', present: 'ఇప్పటివరకు', place: 'స్థలం', date: 'తేదీ', signature: 'సంతకం', cgpa: 'CGPA', tools: 'టూల్స్', course: 'కోర్సు / పరీక్ష', board: 'బోర్డు / విశ్వవిద్యాలయం', year: 'సంవత్సరం', marks: 'మార్కులు', contact: 'సంప్రదింపు' },
    decl: 'పైన ఇచ్చిన సమాచారం అంతా నాకు తెలిసినంత వరకు నిజమైనది, సరైనది అని ఇందుమూలంగా ప్రకటిస్తున్నాను.',
    verbs: ['నాయకత్వం వహించాను', 'నిర్మించాను', 'నిర్వహించాను', 'మెరుగుపరిచాను', 'తగ్గించాను', 'పెంచాను', 'ప్రారంభించాను', 'డిజైన్ చేశాను', 'విశ్లేషించాను', 'ఆటోమేట్ చేశాను', 'శిక్షణ ఇచ్చాను', 'చర్చలు జరిపాను', 'ఏర్పాటు చేశాను', 'తయారు చేశాను', 'సమయానికి పూర్తి చేశాను', 'పరిష్కరించాను', 'సమన్వయం చేశాను', 'సాధించాను', 'ప్రణాళిక వేశాను', 'ఆదా చేశాను'],
    sample: {
      name: 'ప్రియా శర్మ', title: 'డేటా అనలిస్ట్', city: 'పుణె, మహారాష్ట్ర',
      summary: 'రిటైల్ అమ్మకాల డేటాలో 2 సంవత్సరాల అనుభవం ఉన్న డేటా అనలిస్ట్. Excel, SQL డేటా నుంచి స్పష్టమైన డాష్‌బోర్డులు తయారు చేస్తాను; వాటితో మేనేజర్లు త్వరగా నిర్ణయాలు తీసుకుంటారు.',
      exp: [{ role: 'డేటా అనలిస్ట్', org: 'సహ్యాద్రి రిటైల్ ప్రై. లి.', place: 'పుణె', start: 'జూలై 2023', end: '', bullets: ['40 మంది స్టోర్ మేనేజర్లు వాడే వారపు అమ్మకాల డాష్‌బోర్డును Power BIలో తయారు చేశాను', 'Excel పనిని ఆటోమేట్ చేసి నెలవారీ రిపోర్ట్ సమయాన్ని 3 రోజుల నుంచి 4 గంటలకు తగ్గించాను', '₹12 లక్షల విలువైన నెమ్మదిగా అమ్ముడయ్యే స్టాక్‌ను గుర్తించి, క్లియరెన్స్ సేల్ ప్రణాళికలో సహాయం చేశాను'] }],
      intern: [{ role: 'బిజినెస్ అనలిస్ట్ ఇంటర్న్', org: 'కొంకణ్ ఫుడ్స్', place: 'ముంబై', start: 'జనవరి 2023', end: 'జూన్ 2023', bullets: ['డిస్ట్రిబ్యూటర్ డేటాలోని 25,000 వరుసలను శుభ్రం చేసి, డూప్లికేట్ ఎంట్రీలను తొలగించాను', 'సేల్స్ హెడ్‌కు ధరలపై ఒక అధ్యయనాన్ని సమర్పించాను'] }],
      projects: [{ title: 'కిరాణా అమ్మకాల అంచనా', tech: 'Python, Excel', bullets: ['5 కిరాణా దుకాణాల వచ్చే నెల అమ్మకాలను 85% ఖచ్చితత్వంతో అంచనా వేశాను'] }],
      edu: [
        { degree: 'B.Com (కంప్యూటర్ అప్లికేషన్స్)', inst: 'ఫెర్గూసన్ కాలేజ్, పుణె', board: 'సావిత్రీబాయి ఫూలే పుణె విశ్వవిద్యాలయం', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'ఇంటర్మీడియట్ (కామర్స్)', inst: 'అభినవ్ జూనియర్ కాలేజ్, పుణె', board: 'మహారాష్ట్ర రాష్ట్ర బోర్డు', year: '2020', score: '88', type: 'pct' },
        { degree: '10వ తరగతి', inst: 'కేంద్రీయ విద్యాలయ, పుణె', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (ప్రాథమిక), డేటా క్లీనింగ్, ప్రెజెంటేషన్',
      certs: [{ name: 'Google Data Analytics సర్టిఫికెట్', issuer: 'Coursera', year: '2023' }],
      languages: 'ఇంగ్లీష్, హిందీ, మరాఠీ',
      achievements: ['బిజినెస్ స్టాటిస్టిక్స్‌లో కాలేజ్ టాపర్ (2022)', 'NSS వాలంటీర్: 60 మంది మహిళలకు 3 రోజుల డిజిటల్ అక్షరాస్యత శిబిరం నిర్వహించాను']
    }
  },
  kn: {
    h: { summary: 'ಸಾರಾಂಶ', experience: 'ಕೆಲಸದ ಅನುಭವ', internships: 'ಇಂಟರ್ನ್‌ಶಿಪ್', projects: 'ಪ್ರಾಜೆಕ್ಟ್‌ಗಳು', education: 'ಶಿಕ್ಷಣ', skills: 'ಕೌಶಲಗಳು', certs: 'ಪ್ರಮಾಣಪತ್ರಗಳು', languages: 'ತಿಳಿದ ಭಾಷೆಗಳು', achievements: 'ಸಾಧನೆಗಳು', personal: 'ವೈಯಕ್ತಿಕ ವಿವರಗಳು', declaration: 'ಘೋಷಣೆ', job: 'ಉದ್ಯೋಗ ಸಂಬಂಧಿ ವಿವರಗಳು' },
    l: { phone: 'ಫೋನ್', email: 'ಇಮೇಲ್', address: 'ವಿಳಾಸ', links: 'ಲಿಂಕ್‌ಗಳು', dob: 'ಹುಟ್ಟಿದ ದಿನಾಂಕ', father: 'ತಂದೆ / ತಾಯಿಯ ಹೆಸರು', nationality: 'ರಾಷ್ಟ್ರೀಯತೆ', notice: 'ನೋಟಿಸ್ ಅವಧಿ', ctc_cur: 'ಈಗಿನ CTC', ctc_exp: 'ನಿರೀಕ್ಷಿತ CTC', present: 'ಇಲ್ಲಿಯವರೆಗೆ', place: 'ಸ್ಥಳ', date: 'ದಿನಾಂಕ', signature: 'ಸಹಿ', cgpa: 'CGPA', tools: 'ಟೂಲ್‌ಗಳು', course: 'ಕೋರ್ಸ್ / ಪರೀಕ್ಷೆ', board: 'ಮಂಡಳಿ / ವಿಶ್ವವಿದ್ಯಾಲಯ', year: 'ವರ್ಷ', marks: 'ಅಂಕಗಳು', contact: 'ಸಂಪರ್ಕ' },
    decl: 'ಮೇಲೆ ನೀಡಿರುವ ಎಲ್ಲ ಮಾಹಿತಿಯು ನನಗೆ ತಿಳಿದಮಟ್ಟಿಗೆ ಸತ್ಯ ಮತ್ತು ಸರಿಯಾಗಿದೆ ಎಂದು ಈ ಮೂಲಕ ಘೋಷಿಸುತ್ತೇನೆ.',
    verbs: ['ಮುನ್ನಡೆಸಿದೆ', 'ನಿರ್ಮಿಸಿದೆ', 'ನಿರ್ವಹಿಸಿದೆ', 'ಸುಧಾರಿಸಿದೆ', 'ಕಡಿಮೆ ಮಾಡಿದೆ', 'ಹೆಚ್ಚಿಸಿದೆ', 'ಆರಂಭಿಸಿದೆ', 'ವಿನ್ಯಾಸ ಮಾಡಿದೆ', 'ವಿಶ್ಲೇಷಿಸಿದೆ', 'ಸ್ವಯಂಚಾಲಿತಗೊಳಿಸಿದೆ', 'ತರಬೇತಿ ನೀಡಿದೆ', 'ಮಾತುಕತೆ ನಡೆಸಿದೆ', 'ಆಯೋಜಿಸಿದೆ', 'ರಚಿಸಿದೆ', 'ಸಮಯಕ್ಕೆ ಮುಗಿಸಿದೆ', 'ಪರಿಹರಿಸಿದೆ', 'ಸಮನ್ವಯ ಮಾಡಿದೆ', 'ಸಾಧಿಸಿದೆ', 'ಯೋಜಿಸಿದೆ', 'ಉಳಿತಾಯ ಮಾಡಿದೆ'],
    sample: {
      name: 'ಪ್ರಿಯಾ ಶರ್ಮಾ', title: 'ಡೇಟಾ ಅನಲಿಸ್ಟ್', city: 'ಪುಣೆ, ಮಹಾರಾಷ್ಟ್ರ',
      summary: 'ಚಿಲ್ಲರೆ ಮಾರಾಟದ ಡೇಟಾದಲ್ಲಿ 2 ವರ್ಷಗಳ ಅನುಭವವಿರುವ ಡೇಟಾ ಅನಲಿಸ್ಟ್. Excel ಮತ್ತು SQL ಡೇಟಾದಿಂದ ಸ್ಪಷ್ಟ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗಳನ್ನು ಮಾಡುತ್ತೇನೆ; ಅವುಗಳಿಂದ ಮ್ಯಾನೇಜರ್‌ಗಳು ಬೇಗ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಳ್ಳುತ್ತಾರೆ.',
      exp: [{ role: 'ಡೇಟಾ ಅನಲಿಸ್ಟ್', org: 'ಸಹ್ಯಾದ್ರಿ ರೀಟೇಲ್ ಪ್ರೈ. ಲಿ.', place: 'ಪುಣೆ', start: 'ಜುಲೈ 2023', end: '', bullets: ['40 ಸ್ಟೋರ್ ಮ್ಯಾನೇಜರ್‌ಗಳು ಬಳಸುವ ವಾರದ ಮಾರಾಟ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಅನ್ನು Power BI ನಲ್ಲಿ ನಿರ್ಮಿಸಿದೆ', 'Excel ಕೆಲಸವನ್ನು ಸ್ವಯಂಚಾಲಿತಗೊಳಿಸಿ ಮಾಸಿಕ ವರದಿಯ ಸಮಯವನ್ನು 3 ದಿನಗಳಿಂದ 4 ಗಂಟೆಗೆ ಇಳಿಸಿದೆ', '₹12 ಲಕ್ಷದ ನಿಧಾನವಾಗಿ ಮಾರಾಟವಾಗುವ ಸ್ಟಾಕ್ ಪತ್ತೆಹಚ್ಚಿ ಕ್ಲಿಯರೆನ್ಸ್ ಸೇಲ್ ಯೋಜನೆಗೆ ನೆರವಾದೆ'] }],
      intern: [{ role: 'ಬಿಸಿನೆಸ್ ಅನಲಿಸ್ಟ್ ಇಂಟರ್ನ್', org: 'ಕೊಂಕಣ ಫುಡ್ಸ್', place: 'ಮುಂಬೈ', start: 'ಜನವರಿ 2023', end: 'ಜೂನ್ 2023', bullets: ['ವಿತರಕರ ಡೇಟಾದ 25,000 ಸಾಲುಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ ನಕಲಿ ನಮೂದುಗಳನ್ನು ತೆಗೆದೆ', 'ಸೇಲ್ಸ್ ಹೆಡ್ ಮುಂದೆ ಬೆಲೆಗಳ ಕುರಿತ ಅಧ್ಯಯನವನ್ನು ಮಂಡಿಸಿದೆ'] }],
      projects: [{ title: 'ಕಿರಾಣಿ ಮಾರಾಟದ ಮುನ್ಸೂಚನೆ', tech: 'Python, Excel', bullets: ['5 ಕಿರಾಣಿ ಅಂಗಡಿಗಳ ಮುಂದಿನ ತಿಂಗಳ ಮಾರಾಟವನ್ನು 85% ನಿಖರವಾಗಿ ಊಹಿಸಿದೆ'] }],
      edu: [
        { degree: 'B.Com (ಕಂಪ್ಯೂಟರ್ ಅಪ್ಲಿಕೇಶನ್ಸ್)', inst: 'ಫರ್ಗ್ಯೂಸನ್ ಕಾಲೇಜು, ಪುಣೆ', board: 'ಸಾವಿತ್ರಿಬಾಯಿ ಫುಲೆ ಪುಣೆ ವಿಶ್ವವಿದ್ಯಾಲಯ', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'ದ್ವಿತೀಯ ಪಿಯುಸಿ (ವಾಣಿಜ್ಯ)', inst: 'ಅಭಿನವ್ ಜೂನಿಯರ್ ಕಾಲೇಜು, ಪುಣೆ', board: 'ಮಹಾರಾಷ್ಟ್ರ ರಾಜ್ಯ ಮಂಡಳಿ', year: '2020', score: '88', type: 'pct' },
        { degree: 'ಎಸ್ಎಸ್ಎಲ್‌ಸಿ (10ನೇ ತರಗತಿ)', inst: 'ಕೇಂದ್ರೀಯ ವಿದ್ಯಾಲಯ, ಪುಣೆ', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (ಮೂಲ), ಡೇಟಾ ಕ್ಲೀನಿಂಗ್, ಪ್ರೆಸೆಂಟೇಶನ್',
      certs: [{ name: 'Google Data Analytics ಪ್ರಮಾಣಪತ್ರ', issuer: 'Coursera', year: '2023' }],
      languages: 'ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ, ಮರಾಠಿ',
      achievements: ['ಬಿಸಿನೆಸ್ ಸ್ಟ್ಯಾಟಿಸ್ಟಿಕ್ಸ್‌ನಲ್ಲಿ ಕಾಲೇಜಿಗೆ ಪ್ರಥಮ (2022)', 'NSS ಸ್ವಯಂಸೇವಕಿ: 60 ಮಹಿಳೆಯರಿಗೆ 3 ದಿನಗಳ ಡಿಜಿಟಲ್ ಸಾಕ್ಷರತಾ ಶಿಬಿರ ನಡೆಸಿದೆ']
    }
  },
  ml: {
    h: { summary: 'സംഗ്രഹം', experience: 'പ്രവൃത്തിപരിചയം', internships: 'ഇന്റേൺഷിപ്പുകൾ', projects: 'പ്രോജക്റ്റുകൾ', education: 'വിദ്യാഭ്യാസം', skills: 'കഴിവുകൾ', certs: 'സർട്ടിഫിക്കറ്റുകൾ', languages: 'അറിയാവുന്ന ഭാഷകൾ', achievements: 'നേട്ടങ്ങൾ', personal: 'വ്യക്തിഗത വിവരങ്ങൾ', declaration: 'സത്യപ്രസ്താവന', job: 'ജോലി സംബന്ധമായ വിവരങ്ങൾ' },
    l: { phone: 'ഫോൺ', email: 'ഇമെയിൽ', address: 'വിലാസം', links: 'ലിങ്കുകൾ', dob: 'ജനനത്തീയതി', father: 'അച്ഛന്റെ / അമ്മയുടെ പേര്', nationality: 'ദേശീയത', notice: 'നോട്ടീസ് കാലാവധി', ctc_cur: 'നിലവിലെ CTC', ctc_exp: 'പ്രതീക്ഷിക്കുന്ന CTC', present: 'ഇതുവരെ', place: 'സ്ഥലം', date: 'തീയതി', signature: 'ഒപ്പ്', cgpa: 'CGPA', tools: 'ടൂളുകൾ', course: 'കോഴ്സ് / പരീക്ഷ', board: 'ബോർഡ് / സർവകലാശാല', year: 'വർഷം', marks: 'മാർക്ക്', contact: 'ബന്ധപ്പെടാൻ' },
    decl: 'മുകളിൽ നൽകിയ എല്ലാ വിവരങ്ങളും എന്റെ അറിവിലും വിശ്വാസത്തിലും സത്യവും ശരിയുമാണെന്ന് ഇതിനാൽ പ്രസ്താവിക്കുന്നു.',
    verbs: ['നയിച്ചു', 'നിർമ്മിച്ചു', 'കൈകാര്യം ചെയ്തു', 'മെച്ചപ്പെടുത്തി', 'കുറച്ചു', 'വർദ്ധിപ്പിച്ചു', 'ആരംഭിച്ചു', 'രൂപകൽപ്പന ചെയ്തു', 'വിശകലനം ചെയ്തു', 'ഓട്ടോമേറ്റ് ചെയ്തു', 'പരിശീലനം നൽകി', 'ചർച്ച ചെയ്ത് ഉറപ്പിച്ചു', 'സംഘടിപ്പിച്ചു', 'തയ്യാറാക്കി', 'സമയത്ത് പൂർത്തിയാക്കി', 'പരിഹരിച്ചു', 'ഏകോപിപ്പിച്ചു', 'നേടി', 'ആസൂത്രണം ചെയ്തു', 'ലാഭിച്ചു'],
    sample: {
      name: 'പ്രിയ ശർമ്മ', title: 'ഡാറ്റ അനലിസ്റ്റ്', city: 'പൂനെ, മഹാരാഷ്ട്ര',
      summary: 'റീട്ടെയിൽ വിൽപ്പന ഡാറ്റയിൽ 2 വർഷത്തെ പരിചയമുള്ള ഡാറ്റ അനലിസ്റ്റ്. Excel, SQL ഡാറ്റയിൽ നിന്ന് വ്യക്തമായ ഡാഷ്ബോർഡുകൾ ഉണ്ടാക്കുന്നു; ഇതുവഴി മാനേജർമാർക്ക് വേഗത്തിൽ തീരുമാനമെടുക്കാം.',
      exp: [{ role: 'ഡാറ്റ അനലിസ്റ്റ്', org: 'സഹ്യാദ്രി റീട്ടെയിൽ പ്രൈ. ലി.', place: 'പൂനെ', start: 'ജൂലൈ 2023', end: '', bullets: ['40 സ്റ്റോർ മാനേജർമാർ ഉപയോഗിക്കുന്ന പ്രതിവാര വിൽപ്പന ഡാഷ്ബോർഡ് Power BI-ൽ നിർമ്മിച്ചു', 'Excel ജോലികൾ ഓട്ടോമേറ്റ് ചെയ്ത് പ്രതിമാസ റിപ്പോർട്ടിന്റെ സമയം 3 ദിവസത്തിൽ നിന്ന് 4 മണിക്കൂറാക്കി കുറച്ചു', '₹12 ലക്ഷത്തിന്റെ പതുക്കെ വിറ്റുപോകുന്ന സ്റ്റോക്ക് കണ്ടെത്തി ക്ലിയറൻസ് സെയിൽ ആസൂത്രണത്തിൽ സഹായിച്ചു'] }],
      intern: [{ role: 'ബിസിനസ് അനലിസ്റ്റ് ഇന്റേൺ', org: 'കൊങ്കൺ ഫുഡ്സ്', place: 'മുംബൈ', start: 'ജനുവരി 2023', end: 'ജൂൺ 2023', bullets: ['വിതരണക്കാരുടെ ഡാറ്റയിലെ 25,000 വരികൾ വൃത്തിയാക്കി ആവർത്തിച്ച എൻട്രികൾ നീക്കി', 'സെയിൽസ് ഹെഡിന് മുന്നിൽ വിലനിർണ്ണയ പഠനം അവതരിപ്പിച്ചു'] }],
      projects: [{ title: 'പലചരക്ക് വിൽപ്പന പ്രവചനം', tech: 'Python, Excel', bullets: ['5 പലചരക്ക് കടകളുടെ അടുത്ത മാസത്തെ വിൽപ്പന 85% കൃത്യതയോടെ പ്രവചിച്ചു'] }],
      edu: [
        { degree: 'B.Com (കമ്പ്യൂട്ടർ ആപ്ലിക്കേഷൻസ്)', inst: 'ഫെർഗൂസൺ കോളേജ്, പൂനെ', board: 'സാവിത്രിബായ് ഫുലെ പൂനെ സർവകലാശാല', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'പ്ലസ് ടു (കൊമേഴ്സ്)', inst: 'അഭിനവ് ജൂനിയർ കോളേജ്, പൂനെ', board: 'മഹാരാഷ്ട്ര സംസ്ഥാന ബോർഡ്', year: '2020', score: '88', type: 'pct' },
        { degree: 'പത്താം ക്ലാസ്', inst: 'കേന്ദ്രീയ വിദ്യാലയം, പൂനെ', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (അടിസ്ഥാനം), ഡാറ്റ ക്ലീനിംഗ്, പ്രസന്റേഷൻ',
      certs: [{ name: 'Google Data Analytics സർട്ടിഫിക്കറ്റ്', issuer: 'Coursera', year: '2023' }],
      languages: 'ഇംഗ്ലീഷ്, ഹിന്ദി, മറാഠി',
      achievements: ['ബിസിനസ് സ്റ്റാറ്റിസ്റ്റിക്സിൽ കോളേജിൽ ഒന്നാം സ്ഥാനം (2022)', 'NSS വോളണ്ടിയർ: 60 സ്ത്രീകൾക്കായി 3 ദിവസത്തെ ഡിജിറ്റൽ സാക്ഷരതാ ക്യാമ്പ് നടത്തി']
    }
  },
  ur: {
    h: { summary: 'خلاصہ', experience: 'کام کا تجربہ', internships: 'انٹرن شپ', projects: 'پروجیکٹ', education: 'تعلیم', skills: 'مہارتیں', certs: 'سرٹیفکیٹ', languages: 'معلوم زبانیں', achievements: 'کامیابیاں', personal: 'ذاتی تفصیلات', declaration: 'اقرار نامہ', job: 'ملازمت سے متعلق معلومات' },
    l: { phone: 'فون', email: 'ای میل', address: 'پتہ', links: 'لنکس', dob: 'تاریخ پیدائش', father: 'والد / والدہ کا نام', nationality: 'قومیت', notice: 'نوٹس کی مدت', ctc_cur: 'موجودہ CTC', ctc_exp: 'متوقع CTC', present: 'اب تک', place: 'مقام', date: 'تاریخ', signature: 'دستخط', cgpa: 'CGPA', tools: 'ٹولز', course: 'کورس / امتحان', board: 'بورڈ / یونیورسٹی', year: 'سال', marks: 'نمبر', contact: 'رابطہ' },
    decl: 'میں اقرار کرتا/کرتی ہوں کہ اوپر دی گئی تمام معلومات میرے علم اور یقین کے مطابق درست اور صحیح ہیں۔',
    verbs: ['قیادت کی', 'بنایا', 'سنبھالا', 'بہتر بنایا', 'کم کیا', 'بڑھایا', 'شروع کیا', 'ڈیزائن کیا', 'تجزیہ کیا', 'خودکار بنایا', 'تربیت دی', 'بات چیت سے طے کیا', 'منعقد کیا', 'تیار کیا', 'وقت پر مکمل کیا', 'حل کیا', 'ہم آہنگی کی', 'حاصل کیا', 'منصوبہ بنایا', 'بچت کی'],
    sample: {
      name: 'پریا شرما', title: 'ڈیٹا اینالسٹ', city: 'پونے، مہاراشٹر',
      summary: 'ریٹیل فروخت کے ڈیٹا میں 2 سال کے تجربے والی ڈیٹا اینالسٹ۔ Excel اور SQL کے ڈیٹا سے صاف ڈیش بورڈ بناتی ہوں، جن سے منیجر جلد فیصلے کر پاتے ہیں۔',
      exp: [{ role: 'ڈیٹا اینالسٹ', org: 'سہیادری ریٹیل پرائیویٹ لمیٹڈ', place: 'پونے', start: 'جولائی 2023', end: '', bullets: ['Power BI میں ہفتہ وار فروخت کا ڈیش بورڈ بنایا جسے 40 اسٹور منیجر استعمال کرتے ہیں', 'Excel کا کام خودکار بنا کر ماہانہ رپورٹ کا وقت 3 دن سے گھٹا کر 4 گھنٹے کیا', '₹12 لاکھ کا آہستہ بکنے والا اسٹاک ڈھونڈا اور کلیئرنس سیل کی منصوبہ بندی میں مدد کی'] }],
      intern: [{ role: 'بزنس اینالسٹ انٹرن', org: 'کونکن فوڈز', place: 'ممبئی', start: 'جنوری 2023', end: 'جون 2023', bullets: ['تقسیم کاروں کے ڈیٹا کی 25,000 قطاریں صاف کیں اور دہرائی گئی اندراجات ہٹائیں', 'سیلز ہیڈ کے سامنے قیمتوں پر ایک مطالعہ پیش کیا'] }],
      projects: [{ title: 'کریانہ فروخت کا اندازہ', tech: 'Python, Excel', bullets: ['5 کریانہ دکانوں کی اگلے مہینے کی فروخت کا 85% درست اندازہ لگایا'] }],
      edu: [
        { degree: 'B.Com (کمپیوٹر ایپلی کیشنز)', inst: 'فرگیوسن کالج، پونے', board: 'ساوتری بائی پھلے پونے یونیورسٹی', year: '2023', score: '8.4', type: 'cgpa' },
        { degree: 'بارہویں جماعت (کامرس)', inst: 'ابھینو جونیئر کالج، پونے', board: 'مہاراشٹر اسٹیٹ بورڈ', year: '2020', score: '88', type: 'pct' },
        { degree: 'دسویں جماعت', inst: 'کیندریہ ودیالیہ، پونے', board: 'CBSE', year: '2018', score: '91', type: 'pct' }
      ],
      skills: 'Excel, SQL, Power BI, Python (بنیادی)، ڈیٹا کی صفائی، پریزنٹیشن',
      certs: [{ name: 'Google Data Analytics سرٹیفکیٹ', issuer: 'Coursera', year: '2023' }],
      languages: 'انگریزی، ہندی، مراٹھی',
      achievements: ['بزنس اسٹیٹسٹکس میں کالج ٹاپر (2022)', 'NSS رضاکار: 60 خواتین کے لیے 3 دن کا ڈیجیٹل خواندگی کیمپ چلایا']
    }
  }
};

/* outside India (the world version, English): the headings, the example and the paper of the country that was chosen. PLACES: town, a second town and the languages of the example; a country that is not there gets its own name as the place. */
window.APP_CONTENT_WORLD = function (EDU) {
  var PLACES = {
    US: ['Denver, CO', 'Boulder, CO', 'English, Spanish'], CA: ['Halifax, NS', 'Moncton, NB', 'English, French'], GB: ['Leeds', 'York', 'English, French'], IE: ['Cork', 'Limerick', 'English, Irish'], AU: ['Adelaide SA', 'Perth WA', 'English, Italian'], NZ: ['Dunedin', 'Christchurch', 'English, Māori'],
    ZA: ['Durban', 'Cape Town', 'English, Zulu'], NG: ['Ibadan', 'Lagos', 'English, Yoruba'], KE: ['Nakuru', 'Nairobi', 'English, Swahili'], GH: ['Kumasi', 'Accra', 'English, Twi'], EG: ['Alexandria', 'Cairo', 'Arabic, English'], AE: ['Sharjah', 'Dubai', 'Arabic, English'], SA: ['Dammam', 'Jeddah', 'Arabic, English'],
    DE: ['Leipzig', 'Dresden', 'German, English'], AT: ['Graz', 'Linz', 'German, English'], CH: ['Bern', 'Basel', 'German, French, English'], FR: ['Nantes', 'Rennes', 'French, English'], BE: ['Ghent', 'Bruges', 'Dutch, French, English'], NL: ['Utrecht', 'Arnhem', 'Dutch, English'], ES: ['Valencia', 'Seville', 'Spanish, English'], PT: ['Porto', 'Braga', 'Portuguese, English'], IT: ['Bologna', 'Turin', 'Italian, English'],
    SE: ['Uppsala', 'Gothenburg', 'Swedish, English'], NO: ['Bergen', 'Trondheim', 'Norwegian, English'], DK: ['Aarhus', 'Odense', 'Danish, English'], FI: ['Tampere', 'Turku', 'Finnish, Swedish, English'], PL: ['Poznań', 'Wrocław', 'Polish, English'],
    BR: ['Curitiba', 'Recife', 'Portuguese, English'], MX: ['Puebla', 'Querétaro', 'Spanish, English'], AR: ['Rosario', 'Córdoba', 'Spanish, English'], CO: ['Medellín', 'Cali', 'Spanish, English'], CL: ['Valparaíso', 'Concepción', 'Spanish, English'], PH: ['Cebu City', 'Davao City', 'Filipino, English'],
    SG: ['Singapore', 'Singapore', 'English, Mandarin'], MY: ['Ipoh', 'Penang', 'Malay, English'], ID: ['Bandung', 'Surabaya', 'Indonesian, English'], JP: ['Sendai', 'Nagoya', 'Japanese, English'], KR: ['Daejeon', 'Busan', 'Korean, English'],
    PK: ['Multan', 'Lahore', 'Urdu, English'], BD: ['Khulna', 'Dhaka', 'Bengali, English'], NP: ['Pokhara', 'Kathmandu', 'Nepali, English'], LK: ['Kandy', 'Colombo', 'Sinhala, Tamil, English']
  };
  var c = EDU.region.c, P = PLACES[c] || [EDU.region.n, EDU.region.n, 'English, French'];
  var letter = ' US CA MX PH CL CO CR GT SV NI PA DO VE HN PR '.indexOf(' ' + c + ' ') >= 0;        /* the school words of the example go with these countries; the paper itself: EDU.paper */
  var money = function (n) { return EDU.cur + EDU.fmt(EDU.sample(n)); }, gpa = / (US|CA|PH) /.test(' ' + c + ' '), z = letter || EDU.tag === 'en-US';
  return {
    money: money,
    en: {
      h: { summary: 'Summary', experience: 'Work Experience', internships: 'Internships', projects: 'Projects', education: 'Education', skills: 'Skills', certs: 'Certifications', languages: 'Languages', achievements: 'Achievements', personal: 'Personal Details', declaration: 'Declaration', job: 'Availability and Salary' },
      l: { phone: 'Phone', email: 'Email', address: 'Address', links: 'Links', dob: 'Date of birth', father: '', nationality: 'Nationality', notice: 'Notice period', ctc_cur: 'Current salary', ctc_exp: 'Expected salary', present: 'Present', place: 'Place', date: 'Date', signature: 'Signature', cgpa: 'GPA', tools: 'Tools', course: 'Course', board: 'Place', year: 'Year', marks: 'Grade', contact: 'Contact' },
      decl: '',
      verbs: ['Led', 'Built', 'Managed', 'Improved', 'Reduced', 'Increased', 'Launched', 'Designed', z ? 'Analyzed' : 'Analysed', 'Automated', 'Trained', 'Negotiated', z ? 'Organized' : 'Organised', 'Created', 'Delivered', 'Solved', 'Coordinated', 'Achieved', 'Planned', 'Saved'],
      sample: {
        name: 'Emma Baker', title: 'Data Analyst', city: P[0], phone: '+' + EDU.region.tel + ' 555 010 0123', email: 'emma.baker@example.com', links: 'linkedin.com/in/your-name',
        summary: 'Data analyst with 2 years of experience in retail sales data. I turn Excel and SQL data into clear dashboards that help managers decide faster.',
        exp: [{ role: 'Data Analyst', org: 'Northfield Retail', place: P[0], start: 'Jul 2024', end: '', bullets: ['Built a weekly sales dashboard in Power BI used by 40 store managers', 'Cut monthly report time from 3 days to 4 hours by automating Excel work', 'Found ' + money(1200000) + ' of slow-moving stock and helped plan a clearance sale'] }],
        intern: [{ role: 'Business Analyst Intern', org: 'Lakeside Foods', place: P[1], start: 'Jan 2024', end: 'Jun 2024', bullets: ['Cleaned ' + EDU.fmt(25000) + ' rows of customer data and removed duplicate entries', 'Presented a pricing study to the head of sales'] }],
        projects: [{ title: 'Sales forecast for small shops', tech: 'Python, Excel', bullets: ['Predicted next-month sales for 5 local shops with 85% accuracy'] }],
        edu: [{ degree: 'Bachelor of Science in Business Analytics', inst: 'Northgate University', board: P[1], year: '2024', score: gpa ? '3.7' : /^(GB|IE)$/.test(c) ? 'Upper second-class honours (2:1)' : '', type: gpa ? 'cgpa' : 'pct' },
          { degree: letter ? 'High School Diploma' : 'Secondary School Certificate', inst: 'Millbrook High School', board: P[0], year: '2020', score: '', type: 'pct' }],
        skills: 'Excel, SQL, Power BI, Python (basic), Data cleaning, Presentation',
        certs: [{ name: 'Google Data Analytics Certificate', issuer: 'Coursera', year: '2024' }],
        languages: P[2],
        achievements: ['Prize for the best final-year project in Business Statistics (2024)', 'Volunteer: ran a 3-day computer course for 60 older people']
      }
    }
  };
};
