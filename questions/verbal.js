/* Verbal: vocabulary in context, roots and affixes, analogies,
   figurative language, inference, and logic. Level 1 starts near
   3rd grade; level 10 reaches about 6th grade. The answer is stated
   in the text, or it is the only choice that fits. */
(function (root) {
  function item(id, level, prompt, answer, wrongs, explain) {
    return {
      id: id,
      level: level,
      prompt: prompt,
      choices: [answer].concat(wrongs),
      answer: answer,
      explain: explain,
      speak: prompt,
      speakLang: "en-US"
    };
  }

  var items = [
    item("v1a", 1, "Which word means almost the same as begin?", "Start", ["Finish", "Forget", "Borrow"], "Begin and start are synonyms."),
    item("v1b", 1, "Which word is the opposite of ancient?", "Modern", ["Old", "Huge", "Quiet"], "Ancient means very old, so the opposite is modern."),
    item("v1c", 1, "Puppy is to dog as kitten is to ___.", "Cat", ["Mouse", "Bird", "Milk"], "A puppy is a baby dog, and a kitten is a baby cat."),
    item("v1d", 1, "Mia's umbrella dripped as she came inside, and her boots were soaked. What was the weather probably like?", "Rainy", ["Sunny and dry", "Hot with no clouds", "Calm and dusty"], "A dripping umbrella and soaked boots are clues that it was raining."),
    item("v1e", 1, "The prefix un- means not. What does unhappy mean?", "Not happy", ["Very happy", "Happy again", "Happy before"], "Un- plus happy means not happy."),
    item("v1f", 1, "Which word does not belong: oak, maple, pine, tulip?", "Tulip", ["Oak", "Maple", "Pine"], "Oak, maple, and pine are trees. A tulip is a flower."),
    item("v1g", 1, "The suffix -ful means full of. What does careful mean?", "Full of care", ["Without care", "Caring again", "Before caring"], "Care plus -ful means full of care."),
    item("v1h", 1, "Leo was exhausted after the long hike, so he fell asleep right away. What does exhausted mean?", "Very tired", ["Very hungry", "Very excited", "Very lost"], "Falling asleep right away is the clue that exhausted means very tired."),
    item("v1i", 1, "Which pair of words are synonyms?", "Large and big", ["Hot and cold", "Up and down", "Fast and slow"], "Synonyms have almost the same meaning. The other pairs are opposites."),
    item("v1j", 1, "Finger is to hand as toe is to ___.", "Foot", ["Hat", "Knee", "Sock"], "A finger is part of a hand, and a toe is part of a foot."),

    item("v2a", 2, "The prefix re- means again. What does rewrite mean?", "Write again", ["Write badly", "Not write", "Write first"], "Re- plus write means write again."),
    item("v2b", 2, "A glance is a quick look. Which sentence uses glance correctly?", "She took a glance at the clock.", ["She ate a glance for lunch.", "The glance barked at the mailman.", "He sat on a soft glance."], "Only the clock sentence uses glance to mean a quick look."),
    item("v2c", 2, "Which word is the opposite of generous?", "Selfish", ["Kind", "Giving", "Helpful"], "A generous person shares. A selfish person does not."),
    item("v2d", 2, "Bird is to nest as bee is to ___.", "Hive", ["Honey", "Flower", "Wing"], "A bird lives in a nest, and a bee lives in a hive."),
    item("v2e", 2, "The sun was blazing, and ice cream ran down Sam's cone onto his hand. Why did the ice cream drip?", "It was melting in the heat", ["Sam was shaking it", "The cone was made of ice", "It was raining"], "A blazing sun means heat, and heat melts ice cream."),
    item("v2f", 2, "Which word means to look at something very closely?", "Examine", ["Ignore", "Toss", "Whisper"], "To examine is to look at something carefully and closely."),
    item("v2g", 2, "Which word does not belong: whisper, mumble, shout, sprint?", "Sprint", ["Whisper", "Mumble", "Shout"], "Whisper, mumble, and shout are ways of speaking. Sprint is a way of running."),
    item("v2h", 2, "Fragile means easy to break. Which object is the most fragile?", "A glass ornament", ["A rubber ball", "A wooden block", "A metal spoon"], "Glass breaks easily, so a glass ornament is fragile."),
    item("v2i", 2, "Bees carry pollen from flower to flower. This helps plants make seeds and fruit. What is the main idea?", "Bees help plants make seeds and fruit", ["Bees are yellow and black", "Flowers smell sweet", "Fruit is good to eat"], "Both sentences are about how bees help plants."),
    item("v2j", 2, "Hot is to cold as wet is to ___.", "Dry", ["Rain", "Water", "Warm"], "Hot and cold are opposites, and so are wet and dry."),

    item("v3a", 3, "The prefix pre- means before. What does preheat mean?", "Heat before", ["Heat again", "Not heat", "Heat too much"], "You preheat an oven before you bake."),
    item("v3b", 3, "The prefix mis- means wrongly. What does misspell mean?", "Spell wrongly", ["Spell again", "Spell quickly", "Spell before"], "Mis- plus spell means to spell something the wrong way."),
    item("v3c", 3, "Water was scarce in the desert, so the travelers drank only tiny sips. What does scarce mean?", "There is not enough", ["Very cold", "Far too much", "Very salty"], "They drank tiny sips because there was not enough water."),
    item("v3d", 3, "Author is to book as composer is to ___.", "Music", ["Painting", "Building", "Recipe"], "An author writes books, and a composer writes music."),
    item("v3e", 3, "The sunset was so vivid that everyone stopped to stare at the bright reds and oranges. Which word is closest to vivid?", "Bright", ["Dull", "Faded", "Sleepy"], "Bright reds and oranges are the clue. Vivid means bright and strong."),
    item("v3f", 3, "A simile compares two things using like or as. Which sentence is a simile?", "Her smile was as bright as the sun.", ["Her smile was bright.", "The sun is a star.", "She smiled at the sun."], "Only the first sentence compares using as."),
    item("v3g", 3, "Noah's stomach growled all through math class. At lunch he found his lunchbox was still on the kitchen counter at home. What can you infer?", "Noah had not eaten and was hungry", ["Noah ate two lunches", "Noah's stomach was full", "Noah left math class early"], "A growling stomach and a forgotten lunch point to hunger."),
    item("v3h", 3, "Which word does not belong: triangle, square, hexagon, cylinder?", "Cylinder", ["Triangle", "Square", "Hexagon"], "A triangle, square, and hexagon are flat shapes. A cylinder is a solid shape."),
    item("v3i", 3, "The suffix -less means without. What does fearless mean?", "Without fear", ["Full of fear", "Afraid again", "Afraid before"], "Fear plus -less means without fear."),
    item("v3j", 3, "Which word is the opposite of expand?", "Shrink", ["Grow", "Stretch", "Widen"], "To expand is to get bigger. To shrink is to get smaller."),

    item("v4a", 4, "Ella was reluctant to jump into the cold pool. She dipped one toe in and stepped back. What does reluctant mean?", "Not eager to do something", ["Very excited", "Very fast", "Very proud"], "Stepping back from the pool shows she did not want to jump."),
    item("v4b", 4, "The root tele means far. Which word names a tool for seeing things that are far away?", "Telescope", ["Microscope", "Kaleidoscope", "Stethoscope"], "Tele means far, and a telescope shows faraway things such as stars."),
    item("v4c", 4, "The root bio means life. Biology is the study of what?", "Living things", ["Rocks", "Stars", "Numbers"], "Bio means life, and -logy means the study of."),
    item("v4d", 4, "A metaphor says one thing is another, without like or as. Which sentence is a metaphor?", "The classroom was a zoo.", ["The classroom was like a zoo.", "The class went to the zoo.", "The zoo had a classroom."], "Saying the classroom was a zoo is a metaphor for a wild, noisy room."),
    item("v4e", 4, "Pen is to write as scissors are to ___.", "Cut", ["Paper", "Sharp", "Draw"], "You use a pen to write and scissors to cut."),
    item("v4f", 4, "Which word is the opposite of cautious?", "Reckless", ["Careful", "Alert", "Watchful"], "A cautious person is careful. A reckless person is not careful at all."),
    item("v4g", 4, "Grandpa looked outside and said, It's raining cats and dogs! What did he mean?", "It is raining very hard", ["Pets are falling from the sky", "It is a little sunny", "The animals are playing outside"], "Raining cats and dogs is an idiom for very heavy rain."),
    item("v4h", 4, "Every student in Ms. Lee's class has a library card. Ari is in Ms. Lee's class. What must be true?", "Ari has a library card", ["Ari has no library card", "Ari is the teacher", "Ari has two library cards"], "If every student has one, and Ari is a student there, Ari has one."),
    item("v4i", 4, "Because the bridge was icy, the bus took the long way around. What was the cause?", "The bridge was icy", ["The bus took the long way", "The bus was late", "The driver was new"], "The icy bridge caused the bus to go the long way. The long way is the effect."),
    item("v4j", 4, "The magician's trick was so ___ that no one in the audience could figure out how it worked. Which word fits best?", "Baffling", ["Obvious", "Boring", "Simple"], "Baffling means so puzzling that no one can explain it."),

    item("v5a", 5, "The inventor built an ingenious machine that folded laundry all by itself. What does ingenious mean?", "Very clever", ["Very noisy", "Very old", "Very heavy"], "A machine that folds laundry alone shows a clever idea."),
    item("v5b", 5, "Maya tried to persuade her parents to get a puppy by listing all the ways she would care for it. What does persuade mean?", "Convince someone to agree", ["Chase someone away", "Forget about someone", "Copy what someone does"], "Listing reasons is a way to convince."),
    item("v5c", 5, "The coach emphasized the word never by saying it loudly and slowly. What does emphasize mean?", "Give special importance to", ["Whisper quietly", "Erase", "Skip over"], "Saying it loudly and slowly makes the word stand out as important."),
    item("v5d", 5, "Brave is to cowardly as generous is to ___.", "Stingy", ["Kind", "Giving", "Rich"], "Brave and cowardly are opposites, and so are generous and stingy."),
    item("v5e", 5, "A consequence is what happens because of an action. Which sentence shows a consequence?", "Max forgot to water the plant, so it wilted.", ["Max has a plant.", "The plant is green.", "Max likes plants a lot."], "The plant wilted because Max forgot to water it."),
    item("v5f", 5, "The old car coughed and groaned its way up the hill. What kind of figurative language is this?", "Personification", ["Simile", "Hyperbole", "Alliteration"], "Coughing and groaning are things people do. Giving them to a car is personification."),
    item("v5g", 5, "Which word has a prefix that means not?", "Impossible", ["Important", "Improve", "Imagine"], "Impossible means not possible. The other words do not use im- to mean not."),
    item("v5h", 5, "Lena checked the forecast, then packed an umbrella and wore her rain boots. What did the forecast most likely say?", "Rain", ["Sunny all day", "A heat wave", "Clear skies"], "An umbrella and rain boots are clues that rain was coming."),
    item("v5i", 5, "Which word does not belong: thrilled, delighted, overjoyed, miserable?", "Miserable", ["Thrilled", "Delighted", "Overjoyed"], "Thrilled, delighted, and overjoyed mean very happy. Miserable means very unhappy."),
    item("v5j", 5, "Microscope is to tiny as telescope is to ___.", "Far away", ["Glass", "Close up", "Heavy"], "A microscope shows tiny things. A telescope shows things far away."),

    item("v6a", 6, "Hyperbole is a huge exaggeration. Which sentence is hyperbole?", "I've told you a million times to tidy your room!", ["I told you twice to tidy your room.", "Please tidy your room.", "Your room is tidy now."], "Nobody says something a million times. It is an exaggeration."),
    item("v6b", 6, "Which word means a good or helpful result?", "Benefit", ["Burden", "Obstacle", "Penalty"], "A benefit is a helpful result. A burden, obstacle, or penalty makes things harder."),
    item("v6c", 6, "The game was rained out, so the coach had to postpone it until next week. What does postpone mean?", "Put off until later", ["Cancel forever", "Play right away", "Win easily"], "Until next week is the clue. Postpone means move to a later time."),
    item("v6d", 6, "The root port means carry. Which word means able to be carried?", "Portable", ["Important", "Report", "Airport"], "Port means carry and -able means able to be, so portable means able to be carried."),
    item("v6e", 6, "Chapter is to book as scene is to ___.", "Play", ["Actor", "Ticket", "Song"], "A book is made of chapters, and a play is made of scenes."),
    item("v6f", 6, "Mia tore toward her birthday presents. Dad laughed and said, Hold your horses! What did he mean?", "Slow down and be patient", ["Go and ride a horse", "Hurry up", "Hold the presents tightly"], "Hold your horses is an idiom that means wait or slow down."),
    item("v6g", 6, "Sara is taller than Ben. Ben is taller than Kai. Who is the shortest?", "Kai", ["Sara", "Ben", "They are all the same height"], "Sara is taller than Ben, and Ben is taller than Kai, so Kai is shortest."),
    item("v6h", 6, "The hikers were famished after climbing all day, so they ate every crumb of dinner. What does famished mean?", "Extremely hungry", ["Extremely tired", "Lost", "Cheerful"], "Eating every crumb after a long climb shows they were very hungry."),
    item("v6i", 6, "Penguins cannot fly, but they are excellent swimmers. Their wings work like flippers, helping them dive deep to catch fish. Which is the best summary?", "Penguins use their wings to swim and hunt instead of to fly.", ["Penguins eat fish.", "Penguins live where it is cold.", "Penguins have wings."], "A summary gives the main idea, not just one small detail."),
    item("v6j", 6, "Which word is the opposite of scarce?", "Plentiful", ["Rare", "Limited", "Missing"], "Scarce means not enough. Plentiful means more than enough."),

    item("v7a", 7, "The root graph means write, and auto means self. What is an autograph?", "A person's own signature", ["A map of a city", "A kind of camera", "A long speech"], "Auto plus graph means writing your own name."),
    item("v7b", 7, "The medicine helped alleviate her headache, and soon she felt well enough to read. What does alleviate mean?", "Make less painful", ["Make worse", "Cause", "Remember"], "Feeling well enough to read shows the pain got smaller."),
    item("v7c", 7, "All the marbles in the red jar are blue. Some marbles in the green jar are blue. Lea picks a marble from the red jar. What color is it?", "Blue", ["Red", "Green", "You cannot tell"], "Every marble in the red jar is blue, so any marble from it is blue."),
    item("v7d", 7, "Thermometer is to temperature as scale is to ___.", "Weight", ["Height", "Time", "Speed"], "A thermometer measures temperature, and a scale measures weight."),
    item("v7e", 7, "On the first day of camp, the counselor played a silly game to break the ice. What does break the ice mean?", "Help people feel comfortable talking", ["Smash a frozen pond", "Ruin a party", "Cool down a drink"], "Break the ice is an idiom for easing an awkward start."),
    item("v7f", 7, "The tortoise kept going slowly and steadily, and he beat the speedy hare, who stopped to nap. What is the lesson?", "Steady effort can win", ["Hares are faster than tortoises", "Naps are always healthy", "Racing is dangerous"], "The theme is that steady, patient work pays off."),
    item("v7g", 7, "Which word is closest in meaning to reluctant?", "Hesitant", ["Eager", "Joyful", "Certain"], "Reluctant and hesitant both mean unsure and not eager."),
    item("v7h", 7, "The author writes: The forest was silent. Not a single bird sang, and the shadows stretched long. What mood does this create?", "Quiet and eerie", ["Loud and cheerful", "Silly and playful", "Angry and fierce"], "Silence and long shadows make a quiet, eerie mood."),
    item("v7i", 7, "The suffix -able means able to be. Which word uses that suffix?", "Readable", ["Table", "Cable", "Fable"], "Readable means able to be read. Table, cable, and fable just end in the same letters."),
    item("v7j", 7, "The power went out during the storm. As a result, what most likely happened?", "The refrigerator stopped running", ["The storm began", "The sun came out", "The lights got brighter"], "Without power, electric machines like a refrigerator stop."),

    item("v8a", 8, "The new bike rack had an unexpected consequence: twice as many students started biking to school. What is a consequence?", "A result of an action", ["A reason for a rule", "A kind of bicycle", "A type of school"], "More students biking was a result of the new bike rack."),
    item("v8b", 8, "Which word is the opposite of conceal?", "Reveal", ["Hide", "Cover", "Bury"], "To conceal is to hide. To reveal is to show."),
    item("v8c", 8, "Drought is to water as famine is to ___.", "Food", ["Rain", "Heat", "Sand"], "A drought is a lack of water, and a famine is a lack of food."),
    item("v8d", 8, "If it is Saturday, the library opens at 10. Today the library opened at 10. Must today be Saturday?", "No, it might open at 10 on other days too", ["Yes, it must be Saturday", "Yes, because libraries close on Sunday", "No, the library is closed today"], "The rule only says what happens on Saturday. Other days could also open at 10."),
    item("v8e", 8, "The root dict means say, and pre- means before. What does predict mean?", "Say what will happen before it happens", ["Say something again", "Say something wrong", "Stop talking"], "Pre- plus dict means to say beforehand."),
    item("v8f", 8, "After the test, Ben grinned and said, That was a piece of cake! What did he mean?", "The test was very easy", ["The test was delicious", "The test was very hard", "There was cake at the test"], "A piece of cake is an idiom for something easy."),
    item("v8g", 8, "Mira gave her umbrella to a soaked stranger at the bus stop and walked home in the rain, smiling. Which word best describes Mira?", "Generous", ["Selfish", "Forgetful", "Fearful"], "Giving away her umbrella and smiling shows she is generous."),
    item("v8h", 8, "Ruth was meticulous: she checked every answer twice and lined up her pencils by size. What does meticulous mean?", "Very careful about details", ["Messy", "In a hurry", "Lazy"], "Checking twice and lining up pencils shows great care with details."),
    item("v8i", 8, "Five friends each shake hands with every other friend once. How many handshakes happen?", "10", ["5", "20", "25"], "The first friend shakes 4 hands, then 3 new ones, then 2, then 1. 4 + 3 + 2 + 1 = 10."),
    item("v8j", 8, "Which word means lucky?", "Fortunate", ["Furious", "Fragile", "Frequent"], "Fortunate means lucky. Furious means very angry, fragile means easy to break, and frequent means often."),

    item("v9a", 9, "Which word means certain to happen and impossible to avoid?", "Inevitable", ["Invisible", "Incredible", "Inexpensive"], "Inevitable means it will surely happen."),
    item("v9b", 9, "A biography is a life story someone writes about another person. What is an autobiography?", "A life story a person writes about themselves", ["A story about cars", "A list of facts about animals", "A made-up fairy tale"], "Auto means self, so an autobiography is your own life story."),
    item("v9c", 9, "The note was ambiguous: some people thought it meant yes, and others thought it meant no. What does ambiguous mean?", "Having more than one possible meaning", ["Very clear", "Very loud", "Very fair"], "People read it two different ways, so it was ambiguous."),
    item("v9d", 9, "I grabbed my backpack and raced to catch the bus. Which point of view is this sentence written in?", "First person", ["Second person", "Third person", "No narrator"], "The words I and my show first person."),
    item("v9e", 9, "Which word is the opposite of transparent?", "Opaque", ["Clear", "See-through", "Glassy"], "Transparent means you can see through it. Opaque means you cannot."),
    item("v9f", 9, "Every bloop is a zib. No zib is green. Is any bloop green?", "No", ["Yes, all of them", "Yes, some of them", "You cannot tell"], "Every bloop is a zib, and no zib is green, so no bloop can be green."),
    item("v9g", 9, "The root geo means earth. Which word shares that root with geography?", "Geology", ["Gentle", "Grapefruit", "Garage"], "Geology is the study of the earth's rocks. It shares geo with geography."),
    item("v9h", 9, "In The Boy Who Cried Wolf, the boy lies about a wolf again and again. When a real wolf comes, nobody believes him. What is the theme?", "If you lie, people may not believe you when you tell the truth", ["Wolves are dangerous", "Sheep need shepherds", "Always shout for help"], "The story teaches that lying ruins trust."),
    item("v9i", 9, "The mayor's speech was so eloquent that the whole crowd rose and cheered. What does eloquent mean?", "Well spoken and moving", ["Far too long", "Hard to hear", "Rude"], "A speech that makes a crowd rise and cheer was spoken beautifully."),
    item("v9j", 9, "What comes next in the pattern: Monday, Wednesday, Friday, ___?", "Sunday", ["Saturday", "Thursday", "Tuesday"], "The pattern skips one day each time. After Friday, skip Saturday to reach Sunday."),

    item("v10a", 10, "Which word means kind and wanting to do good for others?", "Benevolent", ["Malevolent", "Belligerent", "Indifferent"], "Bene means good. Malevolent means wishing harm, belligerent means ready to fight, and indifferent means not caring."),
    item("v10b", 10, "Despite the rain, the team's spirits were not dampened, and they sang all the way home. What does dampened mean here?", "Lowered or discouraged", ["Made wet", "Raised higher", "Painted"], "Their spirits were not dampened, so they stayed cheerful. Here dampened means discouraged, not wet."),
    item("v10c", 10, "Meticulous is to careless as frugal is to ___.", "Wasteful", ["Thrifty", "Careful", "Poor"], "Meticulous and careless are opposites. Frugal means careful with money, so its opposite is wasteful."),
    item("v10d", 10, "A fact can be proven. An opinion is what someone believes. Which statement is an opinion?", "Summer is the best season of the year.", ["Summer has the longest days in the Northern Hemisphere.", "Water freezes at 0 degrees Celsius.", "There are 12 months in a year."], "Best is a judgment. People can disagree, so it is an opinion."),
    item("v10e", 10, "Ava, Ben, and Cy each have one pet: a cat, a dog, or a fish. Ava is allergic to fur. Ben's pet barks. Who has the cat?", "Cy", ["Ava", "Ben", "No one"], "Ben's pet barks, so Ben has the dog. Ava cannot have fur, so she has the fish. That leaves the cat for Cy."),
    item("v10f", 10, "Scratching the bug bite will only aggravate it. What does aggravate mean?", "Make worse", ["Make better", "Celebrate", "Measure"], "Scratching makes a bite itch more, so aggravate means make worse."),
    item("v10g", 10, "A fire station burns down. Why is this an example of irony?", "It is the opposite of what you would expect", ["It is very funny", "It happens every day", "It rhymes"], "Firefighters stop fires, so a fire station burning is the opposite of what you expect."),
    item("v10h", 10, "The prefix anti- means against. Which word describes something that fights germs?", "Antibacterial", ["Antique", "Anthem", "Antenna"], "Anti- plus bacterial means against bacteria. The other words just start with the same letters."),
    item("v10i", 10, "Owls have huge eyes that gather light and soft-edged feathers that let them fly silently. What can you infer about how owls hunt?", "They can sneak up on prey in the dark", ["They hunt only at noon", "They chase prey by hooting loudly", "They hunt underwater"], "Eyes for dim light and silent flight point to quiet hunting at night."),
    item("v10j", 10, "Ephemeral means lasting a very short time. Ephemeral is to permanent as scarce is to ___.", "Abundant", ["Rare", "Brief", "Hidden"], "Ephemeral and permanent are opposites, so the pair for scarce is its opposite, abundant.")
  ];

  root.Q_VERBAL = items;
  if (typeof module !== "undefined" && module.exports) module.exports = items;
})(typeof globalThis !== "undefined" ? globalThis : this);
