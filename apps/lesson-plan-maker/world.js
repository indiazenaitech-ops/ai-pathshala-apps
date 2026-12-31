/* Lesson Plan Maker outside India (AGENTS.md "Outside India"): window.LPM_WORLD, only there. A plain lesson plan, 5E or a week of lessons, a box for the teacher's own standards,
   minutes instead of period numbers, a Monday to Friday week and Letter paper where people print on it. Loaded after strings.js and content.js, before engine.js and app.js. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD, US = R.tag === 'en-US', CA = R.c === 'CA';
  var YEAR = { GB: 1, NZ: 1, AU: 0 }, year = Object.prototype.hasOwnProperty.call(YEAR, R.c), british = R.c === 'GB' || R.c === 'IE';
  /* texts: APP_WORLD is written for the United States; <key>_x = everywhere else ("maths", "Analyse"), <key>_y = where a class is a "Year", <key>_g = the British names of the parts of a lesson.
     Canada says math, analyze and social studies too, but writes colour and centre */
  var LIKE_US = / (sample_fractions|sample_map|sample_ai|f_subject_ph|bl_analyse|week_hint|subj_maths|subj_social|subj_ai) /;
  [[!US, '_x'], [year, '_y'], [british, '_g']].forEach(function (v) {
    if (v[0]) Object.keys(X).forEach(function (k) { if (k.slice(-2) === v[1] && !(CA && LIKE_US.test(' ' + k.slice(0, -2) + ' '))) X[k.slice(0, -2)] = X[k]; });
  });
  if (R.c === 'CA' || R.c === 'ZA') { X.f_class = X.pv_class = 'Grade'; X.f_class_ph = 'e.g. 4'; }
  /* another language abroad: its own words where they are right here too, the rest in English */
  var OWN = ' f_class f_class_ph f_section f_section_ph f_topic sec_outcomes f_outcomes sec_prev f_prev_ph sec_intro sec_steps steps_hint col_teacher col_student sec_recap f_recap_ph sec_hw sec_reflect sec_materials f_assess_ph e5_evaluate_hint ' +
    'subj_maths subj_english subj_social subj_language subj_ai plans_hint pv_class pv_topic pv_outcomes pv_prev pv_materials pv_steps pv_recap pv_hw bl_analyse f_support_ph tip2 tip6 ';
  Object.keys(window.APP_STRINGS).forEach(function (L) {
    Object.keys(X).forEach(function (k) { if (L === 'en' || !window.APP_STRINGS[L][k] || OWN.indexOf(' ' + k + ' ') < 0) window.APP_STRINGS[L][k] = X[k]; });
  });

  var MATH = US || CA ? 'Math' : 'Maths', SOCIAL = US || CA ? 'Social studies' : 'Geography', COMPUTING = US || CA ? 'Computer science' : 'Computing';
  /* Grade 4 is Year 5 in England and New Zealand (the same age) */
  function grade(n) { return String(n + (YEAR[R.c] || 0)); }
  function words(s) {
    if (US) return s;
    s = s.replace(/\bcenter/g, 'centre').replace(/\b([Cc])olor/g, '$1olour').replace(/\b([Pp])ractice(?= telling)/g, '$1ractise').replace(/\bmeter(s?)\b/g, 'metre$1');
    return CA ? s : s.replace(/\bmath\b/g, 'maths').replace(/\bMath\b/g, 'Maths').replace(/\banalyze/g, 'analyse').replace(/\bsummarize/g, 'summarise');
  }
  function deep(v) { if (typeof v === 'string') return words(v); if (Array.isArray(v)) return v.map(deep); if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = deep(v[k]); }); return o; } return v; }

  var SAMPLES = {
    fractions: {
      subjectKey: 'maths', cls: grade(4), subject: MATH, topic: 'Equivalent fractions', duration: 45,
      outcomes: ['Explain why 1/2, 2/4 and 4/8 name the same amount', 'Make an equivalent fraction by multiplying the top and the bottom by the same number', 'Decide whether two fractions are equal and show how they know'],
      prev: 'Students can read and write fractions such as 1/2 and 3/4. Check: hold up a strip folded into 4 parts and ask what one part is called.',
      materials: ['Paper strips', 'Two paper pizzas of the same size', 'Mini whiteboards', 'Worksheet', 'Exit tickets'], comp: ['critical', 'collab', 'comm'],
      intro: 'Show two pizzas of the same size, one cut into 4 slices and one cut into 8. Ask: who eats more, someone with 2 of the 4 slices or someone with 4 of the 8? Vote with thumbs and write the result on the board.',
      steps: [['Fold a strip into halves, then quarters, then eighths. Shade one half and ask what the shaded part is called each time.', 'Fold and shade their own strips, line them up and write every name they find for one half.', 10],
        ['Write 1/2 = 2/4 = 4/8 and ask what happened to the top and to the bottom. Model 2/3 = 4/6 out loud.', 'Say the rule in their own words to a partner, then try 3/4 on the whiteboard.', 12],
        ['Walk around with the answer key. Work with a small group that still mixes up top and bottom.', 'Complete the worksheet in pairs and draw a strip for at least two answers.', 13],
        ['Put up two pairs of fractions, one equal and one not. Ask for a reason, not only a yes or no.', 'Hold up "equal" or "not equal" and explain with a drawing or the rule.', 5]],
      recap: 'Back to the pizzas: who was right, and how can we prove it with numbers?',
      assess: 'Exit ticket: write two fractions equal to 2/3 and draw a strip that proves one of them.', hw: 'Find three things at home that are cut into equal parts. Write each one as a fraction and as an equal fraction.',
      e5: { engage: ['Two pizzas, 4 slices and 8 slices: who eats more, 2 of the 4 or 4 of the 8? Vote and give a reason.', 5, 'Two paper pizzas'],
        explore: ['In pairs, fold and shade strips to find every name for one half. Write the names on sticky notes.', 12, 'Paper strips, sticky notes'],
        explain: ['Collect the names on the board. Students describe the pattern, then name the rule: multiply top and bottom by the same number.', 10, 'Board'],
        elaborate: ['Recipe problem: the recipe asks for 3/4 cup, but only a 1/8 cup is clean. How many times do you fill it?', 12, 'Measuring cups or a picture'],
        evaluate: ['Exit ticket: two fractions equal to 2/3 and a drawing that proves one of them.', 5, 'Exit tickets'] },
      support: 'Give strips that are already folded and stay with halves, quarters and eighths. Let students point and say before they write.', extension: 'Find a fraction between 1/2 and 3/4 and prove it with a strip or a number line.',
      rows: [['Reading', [['Read aloud, chapter 1: who is telling the story?', 'Read 20 minutes'], ['Finding the main idea', 'Read 20 minutes'], ['Main idea and details', 'Read 20 minutes'], ['New words from chapter 2', 'Read 20 minutes'], ['Partner reading and book talk', '']]],
        ['Writing', [['Plan a personal story', ''], ['Strong opening lines', 'Finish the opening'], ['Write the middle', ''], ['Check spelling and punctuation', ''], ['Share with a partner', '']]],
        [MATH, [['Fractions with paper strips', 'Worksheet A'], ['Equivalent fractions', 'Exit ticket corrections'], ['Equivalent fractions on a number line', 'Worksheet B'], ['Comparing two fractions', 'Worksheet C'], ['Fraction quiz and games', '']]],
        ['Science', [['Where does rain come from?', ''], ['', ''], ['Make a water cycle in a bag', 'Draw what you see'], ['', ''], ['Label the water cycle', '']]],
        [SOCIAL, [['', ''], ['Reading a map: symbols and key', ''], ['', ''], ['Map of our school', 'Draw your way to school'], ['', '']]]]
    },
    water: {
      subjectKey: 'science', cls: grade(5), subject: 'Science', topic: 'The water cycle', duration: 50,
      outcomes: ['Describe evaporation, condensation and precipitation in their own words', 'Label a diagram of the water cycle', 'Explain what drives the cycle: heat from the sun'],
      prev: 'Students know that water can be solid, liquid or gas. Check: where does a puddle go on a sunny day?',
      materials: ['Zip bags', 'Blue water and tape', 'Kettle or warm water, plate with ice', 'Diagram to label', 'Markers'], comp: ['critical', 'collab'],
      intro: 'Show two photos of the same playground: after the rain and three hours later. Ask: where did the water go? Collect every idea without judging it.',
      steps: [['Hold a cold plate over warm water (adult only). Ask students to watch the bottom of the plate.', 'Predict first, then write what they see and what they think happened.', 10],
        ['Name the three steps on the board and connect each one with what students saw.', 'Add the words to their own drawing with arrows.', 12],
        ['Help groups to fill a zip bag with a little blue water and tape it to a sunny window.', 'Draw the cycle on the bag with a marker, then set it up and predict how it will look tomorrow.', 18],
        ['Ask one student from each group to tell the story of a drop.', 'Tell the story in one minute, using all three words.', 5]],
      recap: 'Three words, three hand movements: evaporation up, condensation together, precipitation down.',
      assess: 'Label the diagram without the word list. Bonus: add an arrow for the energy of the sun.', hw: 'Look for one place at home where water condenses. Draw it and write one sentence.',
      e5: { engage: ['Playground after the rain and three hours later: where did the water go?', 5, 'Two photos'], explore: ['Set up the bag at the window: a little blue water, sealed, taped to the glass. Predict.', 15, 'Zip bags, blue water, tape'],
        explain: ['Students describe what they saw over the warm water; then add the three science words.', 12, 'Cold plate, warm water'], elaborate: ['Why is there more fog near a lake? Why does a bathroom mirror get wet? Pairs pick one and explain.', 10, 'Question cards'],
        evaluate: ['Label a blank diagram and tell the story of a drop to a partner.', 8, 'Blank diagram'] },
      support: 'Word cards with pictures for the three steps. Students may match before they write.', extension: 'Plan a test: does a wet cloth dry faster in the sun or in the wind? What must stay the same?',
      rows: [['Science', [['Solid, liquid, gas', 'Find one of each at home'], ['The water cycle', 'Water at home drawing'], ['Water cycle in a bag: results', ''], ['Clouds and rain', 'Weather log'], ['Water cycle check', '']]]]
    },
    similes: {
      subjectKey: 'english', cls: grade(5), subject: 'English', topic: 'Similes and metaphors', duration: 45,
      outcomes: ['Tell a simile from a metaphor', 'Explain what a comparison tells the reader', 'Write two comparisons that make a description stronger'],
      prev: 'Students can find adjectives in a text. Check: describe the weather today with one adjective each.',
      materials: ['Short text with comparisons', 'Colored pencils', 'Sentence strips', 'Notebooks'], comp: ['creativity', 'comm'],
      intro: 'Write on the board: "The classroom was loud." and "The classroom was a beehive." Ask: which one can you hear? Why?',
      steps: [['Read the short text aloud. Think out loud at the first comparison: what are the two things, and what do they share?', 'Underline every comparison they find, then compare with a partner.', 12],
        ['Sort the examples into two columns. Point out "like" and "as" in the simile column.', 'Add two examples of their own to the columns.', 10],
        ['Give each pair a plain sentence. Model one change first.', 'Rewrite the sentence once with a simile and once with a metaphor.', 13],
        ['Choose three strips to read aloud and ask what each picture tells us.', 'Listen, guess the feeling and give one compliment to the writer.', 7]],
      recap: 'Thumbs up for a simile, hands together for a metaphor: read six quick examples.',
      assess: 'Exit ticket: rewrite "The dog ran fast." with one comparison and say which kind it is.', hw: 'Find one comparison in a song, a book or an advertisement and write what it means.',
      e5: { engage: ['"Loud" or "a beehive": which one can you hear?', 5, 'Board'], explore: ['Pairs hunt for comparisons in a short text and mark them in two colors.', 12, 'Text, colored pencils'], explain: ['Sort the finds, name simile and metaphor, write a class rule for telling them apart.', 10, 'Chart paper'],
        elaborate: ['Rewrite a plain paragraph with two comparisons.', 13, 'Notebooks'], evaluate: ['Exit ticket: change "The dog ran fast." and name the kind.', 5, 'Exit tickets'] },
      support: 'Sentence starters: "as quiet as ...", "The moon was a ...".', extension: 'Write a six-line poem in which one comparison continues from the first line to the last.',
      rows: [['English', [['Strong verbs', 'Five strong verbs for "walk"'], ['Similes and metaphors', 'Find one comparison'], ['Comparisons in poems', ''], ['Write a poem', 'Finish the poem'], ['Poetry reading', '']]]]
    },
    map: {
      subjectKey: 'social', cls: grade(3), subject: SOCIAL, topic: 'Reading a map', duration: 45,
      outcomes: ['Use the map key to say what a symbol means', 'Give directions with north, south, east and west', 'Draw a simple map with a title, a key and a compass rose'],
      prev: 'Students know left, right, near and far. Check: how do you get from this room to the library?',
      materials: ['Printed map of the area', 'Compass or phone compass', 'Grid paper', 'Colored pencils'], comp: ['critical', 'collab', 'comm'],
      intro: 'Hide an object in the room. Give one student directions with words only, a second student a small sketch. Who finds it first?',
      steps: [['Show the map. Cover the key and ask what the blue line could be, then uncover it.', 'Match five symbols with their meaning.', 10],
        ['Find north in the room and label the four walls.', 'Stand up and turn to the direction that is called.', 8],
        ['Give each pair a start and a goal on the map.', 'Write directions with compass words; another pair tests them.', 12],
        ['Model a map of the classroom with a title, a key and a compass rose.', 'Draw their own map of the playground or their street.', 12]],
      recap: 'What are the three things that every good map needs?', assess: 'Use the map: what is north of the school? What does the green area mean?', hw: 'Draw the way from your home to a place you like. Add a key with three symbols.',
      e5: { engage: ['Words or a sketch: who finds the hidden object first?', 6, 'Small object'], explore: ['Pairs look at a real map and write down five things they can find out.', 10, 'Printed map'], explain: ['Collect the finds; name title, key, compass rose and scale.', 9, 'Board'],
        elaborate: ['Draw a map of the playground and swap: can others use it?', 15, 'Grid paper, pencils'], evaluate: ['Three questions about the map, answered alone.', 5, 'Question slip'] },
      support: 'A map with pictures instead of symbols; point first, then say the word.', extension: 'Add a scale: one square is ten steps. How far is it to the gate?',
      rows: [[SOCIAL, [['What is a map?', ''], ['Reading a map', 'My way from home'], ['Compass directions', ''], ['Map of our school', 'Finish the key'], ['Treasure hunt with a map', '']]]]
    },
    tale: {
      subjectKey: 'language', cls: grade(2), subject: 'Reading', topic: 'Retelling a story: The Tortoise and the Hare', duration: 40,
      outcomes: ['Retell the story with a beginning, a middle and an end', 'Say what the characters want and how they feel', 'Say in one sentence what the story teaches'],
      prev: 'Students can name the characters of a story. Check: who was in the story we read last week?',
      materials: ['The story as a book or printout', 'Three picture cards', 'Paper plates for puppets', 'Crayons'], comp: ['comm', 'creativity', 'values'],
      intro: 'Ask: have you ever lost a race or a game that you were sure you would win? How did it feel?',
      steps: [['Read the story aloud. Stop twice and ask what might happen next.', 'Listen, guess, and show with their face how the hare feels.', 10],
        ['Put up three picture cards in the wrong order.', 'Put them in order and say one sentence for each: first, then, in the end.', 8],
        ['Give each group a tortoise and a hare puppet to color.', 'Practice telling the story with the puppets.', 12],
        ['Invite two groups to perform. Ask what the story wants to tell us.', 'Watch, clap and say the lesson in their own words.', 7]],
      recap: 'Say it with fingers: one for the beginning, two for the middle, three for the end.', assess: 'Each student draws one part of the story and says one sentence about it.', hw: 'Tell the story to somebody at home. Ask them for a story they know.',
      e5: { engage: ['A game you were sure to win: what happened?', 5, 'None'], explore: ['Listen to the story and guess twice what comes next.', 10, 'Book'], explain: ['Order three pictures and use first, then, in the end.', 8, 'Picture cards'],
        elaborate: ['Tell it again with puppets, but change the ending.', 12, 'Puppets, crayons'], evaluate: ['Draw one part and say one sentence about it.', 5, 'Paper'] },
      support: 'Give the first words: "First, the hare ...". Let students point to the picture.', extension: 'Write a new ending in three sentences.',
      rows: [['Reading', [['Characters and setting', 'Read 10 minutes'], ['Retelling a story', 'Tell it at home'], ['First, then, in the end', 'Read 10 minutes'], ['A new ending', ''], ['Puppet show', '']]]]
    },
    ai: {
      subjectKey: 'ai', cls: grade(8), subject: COMPUTING, topic: 'What is AI, and when is it wrong?', duration: 50,
      outcomes: ['Explain in their own words that AI finds patterns in examples', 'Name three places where they already use AI', 'Check an answer from an AI with a second source'],
      prev: 'Students can search the web and compare two pages. Check: how do you decide whether a page is right?',
      materials: ['Projector', '20 picture cards', 'Two AI answers printed out, one with a mistake', 'Notebooks'], comp: ['critical', 'digital', 'collab'],
      intro: 'Stand up if you used AI today. Now read out: map, spam filter, photo search, video suggestions, autocorrect. Stand up again.',
      steps: [['Play "guess my rule": sort picture cards into two groups without saying why.', 'Guess the rule from the examples and test it with a new card.', 10],
        ['Explain that a computer can learn a rule from examples in the same way, and that bad examples give a bad rule.', 'Write one example of a rule that would go wrong.', 12],
        ['Hand out the two printed answers. Do not say that one is wrong.', 'Check every fact in a second source and mark what they can prove.', 18],
        ['Collect rules for using AI for school work and write them on a poster.', 'Suggest one rule each and vote for the best five.', 7]],
      recap: 'Finish the sentence: "AI is good at ..., but I still have to ...".', assess: 'Exit ticket: one thing AI does well, one thing you would always check.', hw: 'Ask an adult where they meet AI at work. Write three sentences.',
      e5: { engage: ['Who used AI today? Read out five everyday examples.', 5, 'None'], explore: ['Guess my rule: learn a rule from sorted picture cards.', 12, 'Picture cards'], explain: ['Learning from examples, and what happens when the examples are bad.', 10, 'Board'],
        elaborate: ['Fact check: which of two printed AI answers can you trust?', 17, 'Two printouts, web'], evaluate: ['One thing AI does well, one thing to check.', 5, 'Exit tickets'] },
      support: 'Mark the three facts to check in the text.', extension: 'Collect ten pictures that would teach a computer the wrong rule for "dog".',
      rows: [[COMPUTING, [['What is AI?', 'AI at home list'], ['How machines learn from examples', ''], ['When AI is wrong', 'Fact check one answer'], ['Our rules for using AI', ''], ['Project: teach a machine', '']]]]
    }
  };
  var EN = {
    bloom: { remember: ['define', 'list', 'name', 'recall', 'label', 'state'], understand: ['explain', 'describe', 'summarize', 'classify', 'compare', 'give examples of'], apply: ['use', 'solve', 'calculate', 'demonstrate', 'show', 'measure'],
      analyse: ['analyze', 'tell apart', 'find the pattern in', 'examine', 'sort', 'infer'], evaluate: ['judge', 'justify', 'decide', 'check', 'argue for', 'rate'], create: ['design', 'make', 'plan', 'compose', 'build', 'invent'] },
    materials: ['Mini whiteboards', 'Textbook', 'Worksheet', 'Chart paper and markers', 'Sticky notes', 'Projector or smartboard', 'Tablets or laptops', 'Exit tickets'],
    ideas: {
      maths: ['Make it with paper: fold or cut shapes to show the idea', 'Think-pair-share on one tricky question', 'Which one does not belong? Give a reason', 'Estimate first, then measure and compare', 'Find this math in a store flyer or a recipe and bring one example'],
      science: ['Predict, observe, explain with a quick demo', 'Draw and label from a real object', 'Group experiment with a shared result table', 'Sort cards into groups and explain the rule', 'One-minute "science reporter" from each group'],
      english: ['Read aloud in pairs and swap roles', 'Act the scene in groups of four', 'Word hunt: find five new words and guess the meaning', 'Write three lines in your own words', 'Hot seat: one student answers as a character'],
      social: ['Timeline across the wall with string and cards', 'Map work: mark five places', 'Role play: one day in that time', 'Compare then and now in a T-chart', 'Interview a grandparent or neighbor and report'],
      language: ['Story circle: each student adds one line', 'Picture talk: describe it in three sentences', 'Find rhyming words and make a chant', 'Running dictation in pairs; check each other', 'Order food in a pretend café'],
      ai: ['Spot the AI: list five apps that use it', 'Human or machine: sort the tasks', 'Pattern game: guess the rule from examples', 'Write a simple chatbot script on paper', 'Debate: is AI always right?'],
      general: ['Think-pair-share: one minute alone, two minutes in pairs', 'Exit ticket: one thing I learned, one question I have', 'Gallery walk: groups put their work on the wall', 'Four corners: agree, disagree, and why', 'Teach it to your partner in one minute']
    }
  };
  if (CA) EN.ideas.social[4] = 'Interview a grandparent or neighbour and report';
  else if (!US) { EN.ideas.social[4] = 'Interview a grandparent or neighbour and report'; EN.ideas.general[1] = 'Exit ticket: one thing I learnt, one question I have'; EN.ideas.maths[4] = 'Find this maths in a shop leaflet or a recipe and bring one example'; }
  SAMPLES = deep(SAMPLES); EN = deep(EN);

  /* the school week: Monday to Friday, or Sunday to Thursday where Friday belongs to the weekend (the browser knows the weekend of every country) */
  var weekend = [6, 7];
  try { var loc = new Intl.Locale('en-' + R.c), wi = loc.getWeekInfo ? loc.getWeekInfo() : loc.weekInfo; if (wi && wi.weekend) weekend = wi.weekend; } catch (e) { }

  window.LPM_WORLD = {
    samples: ['fractions', 'water', 'similes', 'map', 'tale', 'ai'],
    content: function (lang) {
      var A = window.APP_CONTENT || {}, own = A[lang] || {}, en = lang === 'en' || !A[lang];
      return { bloom: en ? EN.bloom : own.bloom, materials: en ? EN.materials : own.materials, ideas: en ? EN.ideas : own.ideas, samples: SAMPLES };
    },
    minutes: 45, lessons: 5,
    /* first day (0 = Sunday), number of days */
    weeks: { mf: [1, 5], ms: [1, 6], st: [0, 5] }, week: weekend.indexOf(5) >= 0 ? 'st' : 'mf',
    date: function (iso) { var p = iso.split('-'); return EDU.dayText(p[0], p[1], p[2]); },
    papers: { letter: ['US Letter', 'letter', '215.9mm', '279.4mm'], a4: ['A4', 'A4', '210mm', '297mm'] }, paper: R.p ? 'letter' : 'a4'
  };
})();
