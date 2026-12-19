/* Kid-friendly multiple-choice questions for all 54 parshiyot,
   plus holiday and general Torah questions.
   Facts are the well-known ones from the text. Nothing frightening.
   Preserves original 190 entries/IDs and adds 3 fresh questions to every group. */
(function (root) {
  function pack(groups) {
    var out = [];
    Object.keys(groups).forEach(function (parsha) {
      groups[parsha].forEach(function (item, index) {
        var wrongs = item[3];
        out.push({
          id: parsha + "-" + (index + 1),
          parsha: parsha,
          level: item[0],
          q: item[1],
          choices: [item[2]].concat(wrongs),
          answer: item[2],
          explain: item[4]
        });
      });
    });
    return out;
  }

  /* Each item: [level, question, answer, [wrong, wrong, wrong], explain] */
  var questions = pack({
    bereshit: [
      [1, "In Bereshit, what did Hashem do on the seventh day?", "He rested", ["He made the sun", "He made the fish", "He made the trees"], "Hashem made the world in six days and rested on the seventh day. That day is Shabbat."],
      [2, "Who are the first man and woman in Bereshit?", "Adam and Chava", ["Noach and Naama", "Avraham and Sarah", "Moshe and Miriam"], "Bereshit tells about Adam and Chava, the first people."],
      [3, "How many days of creating come before the day of rest?", "Six", ["Seven", "Three", "Ten"], "There are six days of creating. The seventh day is Shabbat, the day of rest."],
      [1, "What did Hashem create on the very first day in Bereshit?", "Light", ["Birds", "Fish", "Mountains"], "On day one Hashem said, Let there be light."],
      [2, "On which day were the sun, moon, and stars created?", "The fourth day", ["The first day", "The second day", "The sixth day"], "Light came on day one; the sun, moon, and stars came on day four."],
      [3, "Which garden did Adam and Chava live in?", "Gan Eden", ["Goshen", "Midian", "Beit El"], "Hashem placed Adam and Chava in the beautiful Garden of Eden."]
    ],
    noach: [
      [1, "What did Noach build so his family and the animals could be safe?", "An ark", ["A tall tower", "A stone house", "A raft"], "Hashem told Noach to build an ark. His family and the animals went inside."],
      [2, "After the flood, what sign did Hashem put in the sky?", "A rainbow", ["A new moon", "A flock of birds", "A bright star only"], "Hashem set a rainbow in the clouds as a promise to care for the world."],
      [3, "What did the dove bring back to Noach?", "An olive leaf", ["A fish", "A bunch of grapes", "A stick from the ark"], "The dove came back with an olive leaf. That showed the water was going down."],
      [1, "How many days and nights did the rain fall during the flood?", "Forty", ["Seven", "Ten", "Twelve"], "Rain fell for forty days and forty nights."],
      [2, "Which bird did Noach send out BEFORE the dove?", "A raven", ["An eagle", "A duck", "An owl"], "Noach first sent out a raven before sending the dove."],
      [3, "How many sons did Noach have?", "Three", ["Two", "Five", "Twelve"], "Noach's sons were Shem, Cham, and Yafet."]
    ],
    "lech-lecha": [
      [1, "In Lech-Lecha, what did Hashem tell Avram to do?", "Go to a land Hashem would show him", ["Stay in his old house forever", "Build a boat", "Go down to Egypt to be king"], "Hashem said, go, and I will show you the land."],
      [2, "What new name did Avram get in this parsha?", "Avraham", ["Yitzchak", "Yaakov", "Yosef"], "Hashem changed Avram's name to Avraham."],
      [3, "What new name did Sarai get?", "Sarah", ["Rivkah", "Rachel", "Leah"], "Hashem changed Sarai's name to Sarah."],
      [1, "Which nephew traveled with Avraham?", "Lot", ["Esav", "Yosef", "Lavan"], "Lot traveled with Avraham and Sarah on their journey."],
      [2, "What did Hashem compare Avraham's future family to?", "The stars in the sky", ["Raindrops on a roof", "Rocks in a river", "Leaves in a tent"], "Hashem told Avraham to count the stars if he could."],
      [3, "Which letter was added to Avram's name?", "Hey", ["Alef", "Shin", "Mem"], "Adding a hey turned Avram into Avraham."]
    ],
    vayera: [
      [1, "When guests came to Avraham's tent, what did he do?", "He hurried to give them food and a place to rest", ["He told them to go away", "He hid inside the tent", "He sent them to the river"], "Avraham welcomed the guests. He brought them water and a meal."],
      [2, "What news made Sarah laugh?", "She would have a baby", ["She would move to the sea", "She would build an ark", "She would become a queen that day"], "The guest said Sarah would have a son. She laughed, because it felt surprising."],
      [3, "What is the name of Sarah's baby in Vayera?", "Yitzchak", ["Yishmael", "Yaakov", "Yosef"], "Sarah and Avraham had a son. They named him Yitzchak."],
      [1, "How many special guests visited Avraham's tent?", "Three", ["One", "Seven", "Twelve"], "Three visitors appeared outside Avraham's tent."],
      [2, "What did the name Yitzchak remind everyone of?", "Laughter and joy", ["Rain and clouds", "Sand and sea", "Gold and silver"], "Yitzchak comes from the Hebrew word for laughing."],
      [3, "At the mountain in Vayera, what animal did Avraham find caught in the bushes?", "A ram", ["A dove", "A camel", "A horse"], "A ram was caught by its horns in the thicket."]
    ],
    "chayei-sara": [
      [1, "Where did Avraham's helper meet Rivkah?", "At a well", ["On a mountain", "In a market", "By the sea"], "The helper waited by a well, and Rivkah came to draw water."],
      [2, "What kind thing did Rivkah do?", "She gave water to the helper and to the camels", ["She ran away", "She hid the water", "She sold the camels"], "Rivkah was kind. She watered the helper and all the camels."],
      [3, "Rivkah became the wife of which son of Avraham?", "Yitzchak", ["Yaakov", "Yosef", "Moshe"], "Rivkah went with the helper and became Yitzchak's wife."],
      [1, "What was the name of the cave Avraham bought in Chevron?", "Machpelah", ["Sinai", "Nevo", "Ararat"], "Avraham bought the Cave of Machpelah as a family burial place."],
      [2, "How many camels did Avraham's helper bring on the trip?", "Ten", ["Two", "Four", "Twenty"], "Eliezer brought ten camels loaded with gifts."],
      [3, "Who was the servant Avraham sent to find a wife for Yitzchak?", "Eliezer", ["Lot", "Yitro", "Korach"], "Avraham trusted his loyal helper Eliezer."]
    ],
    toldot: [
      [1, "Who were the twin sons of Yitzchak and Rivkah?", "Yaakov and Esav", ["Yosef and Binyamin", "Moshe and Aharon", "Calev and Yehoshua"], "Rivkah had twins. Their names were Yaakov and Esav."],
      [2, "When Yaakov was born, what was he holding?", "Esav's heel", ["A bowl of soup", "A bow", "A lamb"], "Yaakov was born holding Esav's heel. That is why he is called Yaakov."],
      [3, "How does the parsha describe the two brothers?", "Esav knew hunting, and Yaakov stayed by the tents", ["Both brothers were sailors", "Both brothers were kings", "Yaakov hunted and Esav stayed inside"], "Esav was a hunter. Yaakov was a quiet man who stayed by the tents."],
      [1, "What food did Yaakov cook when Esav came home hungry?", "Red lentil stew", ["Apple pie", "Fish soup", "Honey cake"], "Esav traded his birthright for a bowl of red lentil stew."],
      [2, "What did Yitzchak dig again so his family would have water?", "Wells", ["Tunnels", "Canals", "Lakes"], "Yitzchak dug wells and named the peaceful one Rechovot."],
      [3, "Who helped Yaakov prepare food for Yitzchak?", "His mother Rivkah", ["His sister Miriam", "His brother Yosef", "His uncle Lot"], "Rivkah helped Yaakov bring tasty food to Yitzchak."]
    ],
    vayetzei: [
      [1, "What did Yaakov see in his dream?", "A ladder with angels going up and down", ["A boat on the sea", "A rainbow only", "A burning bush"], "Yaakov dreamed of a ladder reaching to heaven, with angels on it."],
      [2, "Which sister did Yaakov want to marry?", "Rachel", ["Sarah", "Rivkah", "Miriam"], "Yaakov loved Rachel and wanted to marry her."],
      [3, "Who else became Yaakov's wife in this parsha?", "Leah", ["Dinah", "Rivkah", "Chava"], "Leah became Yaakov's wife in this parsha, and Rachel did too."],
      [1, "Whose house did Yaakov travel to in Charan?", "Lavan's", ["Pharaoh's", "Yitro's", "Balak's"], "Lavan was Rivkah's brother and the father of Leah and Rachel."],
      [2, "What did Yaakov use as a pillow before his dream?", "Stones", ["A bag of flour", "A silk blanket", "A wooden box"], "Yaakov lay down with stones under his head and dreamed of the ladder."],
      [3, "Who was Rachel's first son born in Vayetzei?", "Yosef", ["Reuven", "Yehuda", "Binyamin"], "Rachel joyfully named her son Yosef."]
    ],
    vayishlach: [
      [1, "What new name did Yaakov receive?", "Yisrael", ["Avraham", "Yosef", "Yehuda"], "Yaakov's new name was Yisrael."],
      [2, "Which brother did Yaakov go to meet?", "Esav", ["Yosef", "Binyamin", "Aharon"], "Yaakov prepared to meet his brother Esav."],
      [3, "The name Yisrael became the name of what?", "Yaakov's family, the people of Israel", ["A river only", "A kind of bread", "A new city in Egypt"], "Yisrael is the name of Yaakov and of the family that comes from him."],
      [1, "How did Esav greet Yaakov when they finally met?", "He ran to hug and kiss him", ["He ran away", "He hid in a cave", "He refused to speak"], "The brothers reunited with a warm hug."],
      [2, "What did Yaakov send ahead as gifts for Esav?", "Flocks of animals", ["Gold crowns", "Wooden boats", "Bags of grapes"], "Yaakov sent generous flocks as a sign of peace."],
      [3, "Who was Yaakov's youngest son, born in Vayishlach?", "Binyamin", ["Yosef", "Shimon", "Levi"], "Binyamin was the twelfth and youngest son of Yaakov."]
    ],
    vayeshev: [
      [1, "What special gift did Yaakov give Yosef?", "A colorful coat", ["A gold crown", "A pair of shoes", "A wooden boat"], "Yaakov gave Yosef a special colorful coat."],
      [2, "Why were the brothers upset with Yosef?", "They were jealous of him", ["He lost their sheep", "He forgot their names", "He broke the coat"], "The brothers saw that Yaakov loved Yosef, and they felt jealous."],
      [3, "Where was Yosef taken?", "To Egypt", ["To the sea", "Back to Avraham's tent", "To Mount Sinai"], "Yosef was brought down to Egypt."],
      [1, "In Yosef's dream, how many stars bowed to him?", "Eleven", ["Two", "Seven", "Twelve"], "The eleven stars stood for his eleven brothers."],
      [2, "Which brother spoke up to keep Yosef safe in the pit?", "Reuven", ["Dan", "Gad", "Asher"], "Reuven wanted to rescue Yosef and bring him back to Yaakov."],
      [3, "Whose dreams did Yosef explain in Egypt's jail?", "The butler and the baker", ["Two shepherds", "Two kings", "Two captains"], "Both workers had dreams that came true just as Yosef explained."]
    ],
    miketz: [
      [1, "What dream did Pharaoh have?", "Seven fat cows and seven thin cows", ["A ladder of angels", "A talking donkey", "A rainbow"], "Pharaoh dreamed about seven fat cows and seven thin cows."],
      [2, "Who explained Pharaoh's dream?", "Yosef", ["Esav", "The baker", "Bilam"], "Yosef explained the dream. He said Hashem was showing what would happen."],
      [3, "What did the seven fat cows stand for?", "Seven good years of food", ["Seven days of Shabbat", "Seven sons", "Seven rivers"], "Yosef said there would be seven good years, and then seven hard years."],
      [1, "Besides cows, what else did Pharaoh dream about?", "Seven ears of grain", ["Seven silver cups", "Seven tall trees", "Seven big boats"], "Both dreams carried the exact same message."],
      [2, "What holiday usually falls during parshat Miketz?", "Chanukah", ["Pesach", "Purim", "Shavuot"], "We read Miketz on Shabbat Chanukah almost every year!"],
      [3, "What were the names of Yosef's two sons born in Egypt?", "Menashe and Efraim", ["Reuven and Shimon", "Nadab and Avihu", "Gershom and Eliezer"], "Menashe and Efraim grew up in Egypt with Yosef."]
    ],
    vayigash: [
      [1, "What did Yosef tell his brothers when he could not hide anymore?", "I am Yosef", ["I am Pharaoh", "I am Esav", "I am a stranger"], "Yosef said, I am Yosef. Is my father still alive?"],
      [2, "Yosef hugged which younger brother?", "Binyamin", ["Esav", "Reuven", "Yehuda only from far away"], "Yosef hugged his brother Binyamin and cried."],
      [3, "Where did Yaakov's family go to live?", "Egypt", ["Canaan only, and they never left", "Babylon", "The desert by Sinai"], "Yosef brought his father and his family to live in Egypt."],
      [1, "Which brother bravely offered to stay in Egypt to protect Binyamin?", "Yehudah", ["Shimon", "Levi", "Naftali"], "Yehudah's loving speech moved Yosef to reveal who he was."],
      [2, "What part of Egypt did Yaakov's family settle in?", "Goshen", ["Midian", "Chevron", "Shalem"], "Goshen had great grass for their sheep."],
      [3, "What did Yosef send so Yaakov knew the good news was real?", "Wagons full of supplies", ["A single ring", "A silver flute", "A boat"], "Seeing the wagons cheered Yaakov's heart."]
    ],
    vayechi: [
      [1, "Before he died, Yaakov blessed which group?", "His twelve sons", ["Only Yosef", "The people of Egypt", "Pharaoh's helpers"], "Yaakov blessed his twelve sons, each with his own words."],
      [2, "Where did Yaakov ask to be buried?", "In the land of Canaan, with his family", ["In Pharaoh's palace", "At the sea", "In a new city"], "Yaakov asked to be buried in Canaan, in the family burial place."],
      [3, "What promise did Yosef remind his brothers about?", "Hashem would bring them back to their land", ["They would stay in Egypt forever", "They would build a tower", "They would forget the family"], "Yosef said Hashem would remember them and bring them up from Egypt."],
      [1, "Which two grandsons did Yaakov bless to be like him?", "Efraim and Menashe", ["Kayin and Hevel", "Moshe and Aharon", "Gershom and Eliezer"], "Parents still bless children to be like Efraim and Menashe."],
      [2, "How did Yosef treat his brothers after Yaakov passed away?", "He spoke kindly and forgave them", ["He sent them away", "He stopped sharing food", "He locked them in a tent"], "Yosef reassured them that Hashem turned everything to good."],
      [3, "What book of the Torah ends with parshat Vayechi?", "Bereshit", ["Shemot", "Vayikra", "Devarim"], "When we finish Vayechi in synagogue, we say Chazak, Chazak, V'nitchazek!"]
    ],
    shemot: [
      [1, "Where did baby Moshe ride on the river?", "In a basket", ["In a wooden cart", "On a camel", "In a big ship"], "Moshe's mother put him in a basket on the river so he would be safe."],
      [2, "Who found the baby?", "Pharaoh's daughter", ["Sarah", "Rivkah", "A fisherman"], "Pharaoh's daughter found the basket and cared for the baby."],
      [3, "What was special about the bush Moshe saw?", "It burned but it was not used up", ["It was made of gold", "It walked toward him", "It grew grapes"], "The bush was on fire, but the fire did not burn it up. Hashem spoke from it."],
      [1, "Who went with Moshe to help him speak?", "Aharon", ["Yosef", "Pharaoh", "Esav"], "Aharon was Moshe's brother. He helped Moshe speak."],
      [2, "Who watched baby Moshe's basket from near the river?", "His sister Miriam", ["Zipporah", "Rachel", "Rivkah"], "Miriam stood nearby and asked if she could find a nurse for the baby."],
      [3, "Who were the two brave midwives who saved babies in Shemot?", "Shifrah and Puah", ["Leah and Rachel", "Sarah and Rivkah", "Esther and Ruth"], "They did the right thing because they respected Hashem."],
      [1, "What did Moshe's staff turn into at the burning bush?", "A snake", ["A fish", "A sword", "A flower"], "Hashem showed Moshe signs to help him feel brave."]
    ],
    vaera: [
      [1, "Hashem sent Moshe to tell Pharaoh to let the people do what?", "Leave Egypt", ["Build a bigger palace", "Stay forever", "Forget Shabbat"], "Hashem said the people should go out of Egypt."],
      [2, "Who did Moshe and Aharon speak to?", "Pharaoh", ["Avraham", "Yosef", "Bilam"], "Moshe and Aharon went to Pharaoh with Hashem's message."],
      [3, "Which sign in this parsha filled the houses and the river?", "Frogs", ["Snow", "Olive leaves", "Ladders"], "Hashem sent frogs as a sign so Pharaoh would listen."],
      [1, "What was the very first plague in Va'era?", "Blood", ["Hail", "Locusts", "Darkness"], "The river water turned to blood."],
      [2, "Which plague mixed ice and fire together?", "Hail", ["Frogs", "Lice", "Boils"], "Hailstones fell from the sky with fire inside."],
      [3, "How many plagues happen in parshat Va'era?", "Seven", ["Three", "Five", "Ten"], "Va'era tells the first seven plagues, and Bo tells the last three."]
    ],
    bo: [
      [1, "Why was the bread flat when the people left Egypt?", "They left quickly, so it had no time to rise", ["They forgot the water", "The oven was too big", "They wanted soup instead"], "They hurried out. The dough did not rise. That flat bread is matzah."],
      [2, "Which holiday remembers the leaving of Egypt?", "Pesach", ["Chanukah", "Purim", "Shavuot only"], "Pesach remembers the day Hashem took the people out of Egypt."],
      [3, "In Bo, the people finally get to do what?", "Leave Egypt", ["Return to the ark", "Build the Mishkan", "Cross the Jordan"], "After the signs, Pharaoh told them to go, and they left Egypt."],
      [1, "Which plague brought total darkness to Egypt?", "Darkness", ["Frogs", "Hail", "Blood"], "During the darkness, the Jewish homes still had light!"],
      [2, "What bugs covered the plants in Bo?", "Locusts", ["Ants", "Bees", "Ladybugs"], "Locusts ate every green leaf that remained."],
      [3, "What did Hashem say the month of Nisan should be?", "The first month of the calendar", ["The last month", "A month of fasting", "A month of building boats"], "Counting the months by the moon is the first national mitzvah."]
    ],
    beshalach: [
      [1, "How did the people cross the sea?", "Hashem split the sea and they walked through", ["They swam all night", "They went around for a year", "A bridge of boats was waiting"], "Hashem split the sea. The people walked across on dry ground."],
      [2, "What food did Hashem send from the sky?", "Manna", ["Olives", "Fish", "Bread from Egypt"], "Each morning the people found manna, food Hashem sent."],
      [3, "What happened with manna on Shabbat?", "None fell on Shabbat. A double amount fell on Friday", ["It fell only on Shabbat", "It turned into water", "The people had to cook a new kind"], "On Friday they gathered for two days, so they could rest on Shabbat."],
      [1, "Who led the women in singing and dancing with a tambourine?", "Miriam", ["Sarah", "Leah", "Zipporah"], "Miriam sang joyfully after crossing the sea."],
      [2, "What did the water taste like at Marah before Hashem made it sweet?", "Bitter", ["Salty", "Like honey", "Like juice"], "Hashem showed Moshe wood that sweetened the bitter water."],
      [3, "What special name do we give the Shabbat when we read Beshalach?", "Shabbat Shirah (Sabbath of Song)", ["Shabbat Shuva", "Shabbat Hagadol", "Shabbat Chazon"], "It celebrates the famous Song of the Sea!"]
    ],
    yitro: [
      [1, "Who was Moshe's father-in-law?", "Yitro", ["Pharaoh", "Bilam", "Korach"], "Yitro, Moshe's father-in-law, came to visit him."],
      [2, "How many commandments did Hashem speak at Sinai?", "Ten", ["Two", "Seven", "Forty"], "At Mount Sinai, Hashem gave the Ten Commandments."],
      [3, "Where did Hashem give the Ten Commandments?", "Mount Sinai", ["The Nile river", "Yaakov's ladder", "Pharaoh's palace"], "The people stood by Mount Sinai when Hashem spoke the commandments."],
      [1, "What smart advice did Yitro give Moshe?", "Pick good helpers to judge small cases", ["Build a taller tent", "Walk back to Egypt", "Stay up all night"], "Sharing the work helped both Moshe and the people."],
      [2, "Which commandment teaches us to care for our mom and dad?", "Honor your father and mother", ["Eat matzah", "Build a sukkah", "Blow the shofar"], "Honoring parents is the fifth commandment."],
      [3, "What loud sound shook Mount Sinai when the Torah was given?", "A shofar blast", ["A violin", "A flute", "A whisper"], "The shofar grew stronger and stronger at Sinai."]
    ],
    mishpatim: [
      [1, "Mishpatim says to be kind to a stranger. Why?", "Because the people were strangers in Egypt", ["Because strangers bring gold", "Because there are no neighbors", "Because the sea is salty"], "The Torah says you know how it feels to be a stranger, so you must be kind."],
      [2, "What kind of rules are in Mishpatim?", "Fair rules for how people treat each other", ["Rules for building a boat", "A list of kings", "Songs only"], "Mishpatim teaches fair rules for everyday life."],
      [3, "If you find a lost animal, even one that belongs to someone you do not like, what should you do?", "Bring it back", ["Keep it", "Hide it", "Send it into the sea"], "The Torah says to return a lost animal, even an enemy's animal."],
      [1, "What famous words of trust did the people say in Mishpatim?", "We will do and we will listen", ["We will run", "Maybe next year", "Only if it is easy"], "Na'aseh v'nishma showed how eager they were for the Torah."],
      [2, "How many days did Moshe stay on Mount Sinai?", "Forty days and forty nights", ["Seven days", "Ten days", "Two days"], "Moshe learned the Torah directly from Hashem."],
      [3, "Which day does Mishpatim remind us to let our helpers and animals rest on?", "Shabbat", ["Monday", "Wednesday", "Every tenth day"], "Everyone deserves rest on the seventh day."]
    ],
    terumah: [
      [1, "What special place does Terumah tell the people to make?", "The Mishkan", ["Noach's ark", "A palace for Pharaoh", "A tower"], "Terumah gives the command and the plan for the Mishkan. The building itself is told later, in Vayakhel."],
      [2, "What was the Aron, the ark, for?", "It held the tablets", ["It held food for the camels", "It was a drum", "It was Pharaoh's chair"], "The Aron was a special box for the tablets."],
      [3, "Terumah says the gifts for the Mishkan should come from whom?", "People whose hearts want to give", ["People who find them in the sea", "A king who sells them", "Trees in the camp"], "Hashem says to take a gift from every person whose heart moves them. The people actually bring those gifts in Vayakhel."],
      [1, "How many branches did the golden Menorah have?", "Seven", ["Eight", "Nine", "Four"], "Six side branches and a middle stem made seven."],
      [2, "What sat on top of the cover of the Aron?", "Two golden angels (keruvim)", ["A crown", "Seven apples", "A bell"], "Hashem spoke from between the two golden keruvim."],
      [3, "How many loaves of special bread sat on the golden table?", "Twelve", ["Two", "Seven", "Forty"], "One loaf represented each tribe of Israel."]
    ],
    tetzaveh: [
      [1, "Who was the first kohen gadol, the high priest?", "Aharon", ["Pharaoh", "Bilam", "Esav"], "Aharon, Moshe's brother, was the first kohen gadol."],
      [2, "The ner tamid, the lamp that stays lit, uses what?", "Olive oil", ["Sea water", "Honey", "Milk"], "The lamp in the Mishkan was lit with pure olive oil."],
      [3, "Aharon's sons also served as what?", "Kohanim, priests", ["Kings of Egypt", "Spies", "Sailors"], "Aharon and his sons served as the kohanim."],
      [1, "How many sparkling stones were on Aharon's breastplate?", "Twelve", ["Two", "Five", "Eight"], "One stone shone for each of the twelve tribes."],
      [2, "What hung along the bottom edge of Aharon's blue robe?", "Golden bells and pomegranates", ["Silver stars", "Wooden spoons", "Blue ribbons"], "The gentle bells rang as Aharon served."],
      [3, "Which leader's name does NOT appear anywhere in Tetzaveh?", "Moshe", ["Aharon", "David", "Yosef"], "It is the only parsha after Moshe's birth that skips his name."]
    ],
    "ki-tisa": [
      [1, "How does Ki Tisa tell us to spend the week?", "Six days of work, and Shabbat for rest", ["Work every day", "Rest on day three only", "Build all through Shabbat"], "Six days you work. On the seventh day you rest."],
      [2, "The people made a golden calf. What was that?", "A big mistake, and Moshe asked Hashem to forgive them", ["A gift Hashem had asked for", "The Aron", "A new fruit"], "The calf was a mistake. Moshe prayed, and Hashem stayed with the people."],
      [3, "How many tablets did Moshe bring?", "Two", ["Ten tablets", "One tiny stone", "Seven tablets"], "The Ten Commandments were written on two tablets."],
      [1, "What happened to Moshe's face when he came down with the second tablets?", "It shone with light", ["It turned blue", "It was covered in sand", "It looked angry"], "Being close to Hashem made Moshe's face glow."],
      [2, "What special prayer about Hashem's kindness comes from Ki Tisa?", "The 13 Attributes of Mercy", ["The Four Questions", "Havdalah", "Birkat Hamazon"], "We repeat these compassionate words on Yom Kippur."],
      [3, "What coin did each grown-up give when they were counted?", "A half-shekel", ["Ten gold coins", "A silver ring", "A copper cup"], "Everyone gave the exact same half-shekel so everyone counted equally."]
    ],
    vayakhel: [
      [1, "What did Moshe remind the people about before they built?", "Keep Shabbat", ["Forget the Mishkan", "Leave the camp", "Stop giving water"], "Moshe gathered the people and told them to keep Shabbat, and then to build."],
      [2, "Who led the building work?", "Betzalel", ["Pharaoh", "Bilam", "Esav"], "Betzalel was filled with wisdom to lead the work of the Mishkan."],
      [3, "The people brought so many gifts that Moshe said what?", "Stop. We have enough", ["Bring even more gold tomorrow", "Take the gifts back", "Sell the gifts"], "The gifts were more than enough, so Moshe asked the people to stop bringing them."],
      [1, "Who was Betzalel's skilled partner?", "Oholiav", ["Korach", "Balak", "Esav"], "Betzalel and Oholiav worked side by side."],
      [2, "What does Vayakhel mean?", "And he gathered", ["And he slept", "And he ran", "And he sang"], "Moshe gathered the whole community together."],
      [3, "What special work did women contribute to the Mishkan?", "Spinning beautiful yarns and cloth", ["Building boats", "Carrying stones across the sea", "Making clay bricks"], "Women donated mirrors and spun fine fabrics with skill."]
    ],
    pekudei: [
      [1, "What covered the Mishkan to show Hashem's presence?", "A cloud", ["A rainbow only", "A flock of doves", "Snow"], "A cloud rested on the Mishkan. That showed Hashem was with them."],
      [2, "Who counted the materials of the Mishkan in Pekudei?", "The Levites, under Itamar", ["The fish in the sea", "The stars", "Pharaoh's horses"], "The count was at Moshe's command. The Levites did the counting, under Itamar, Aharon's son."],
      [3, "Who set up the Mishkan when the work was finished?", "Moshe", ["Pharaoh", "Yitro", "Korach"], "Moshe set up the Mishkan, just as Hashem had said."],
      [1, "Why did Moshe give a full account of every gold and silver gift?", "To be honest and clear with everyone", ["To sell the Mishkan", "To hide the coins", "To build a palace"], "Honesty builds trust in a community."],
      [2, "What book of the Torah finishes with parshat Pekudei?", "Shemot", ["Bereshit", "Vayikra", "Bamidbar"], "Shemot ends with Hashem's glory filling the completed Mishkan."],
      [3, "What shone above the Mishkan at night?", "A pillar of fire", ["A giant moon", "A star shaped like a crown", "A lantern on a boat"], "Cloud by day and fire by night showed Hashem was with them."]
    ],
    vayikra: [
      [1, "What does the word Vayikra mean?", "And He called", ["And he ran", "And he sang", "And he built"], "Vayikra means And He called. Hashem called to Moshe."],
      [2, "Who did Hashem call at the start of this book?", "Moshe", ["Pharaoh", "Bilam", "Noach"], "Hashem called Moshe from the Mishkan."],
      [3, "Offerings at the Mishkan helped the people do what?", "Feel close to Hashem and say thank you", ["Forget Shabbat", "Leave the Torah", "Hide from the kohanim"], "A person could bring an offering to feel close to Hashem and to say thank you."],
      [1, "What special seasoning was brought with every grain offering?", "Salt", ["Pepper", "Sugar", "Cinnamon"], "Salt reminded the people of Hashem's lasting promise."],
      [2, "Which book of the Torah is Vayikra?", "The third book", ["The first book", "The fourth book", "The fifth book"], "Vayikra sits right in the middle of the Five Books."],
      [3, "What kind of offering could someone bring just to say sorry for a mistake?", "A sin offering (chatat)", ["A tall tower", "A boat", "A golden calf"], "Bringing it helped a person repair a mistake and move forward."]
    ],
    tzav: [
      [1, "What stayed burning on the mizbeach, the altar?", "A fire", ["A bowl of water", "A rainbow", "A pile of snow"], "The fire on the altar was kept going. It was not put out."],
      [2, "The kohanim come from whose family?", "Aharon's family", ["Pharaoh's family", "Bilam's family", "Esav's family"], "The kohanim are from Aharon and his sons."],
      [3, "A korban, an offering, can be a way to say what?", "Thank you", ["Goodbye forever", "I will not come back", "I forgot the mitzvah"], "Some offerings were a way to say thank you to Hashem."],
      [1, "How many days did Moshe teach Aharon and his sons to serve in the Mishkan?", "Seven", ["Two", "Twenty", "Forty"], "For seven days they practiced and prepared."],
      [2, "What does a 'todah' offering celebrate?", "Gratitude and thankfulness", ["Sadness", "Going to sleep", "Rain"], "Todah means thank you — just like Todah Rabah!"],
      [3, "Who cleaned the ashes from the altar each morning?", "A kohen in clean linen clothes", ["Pharaoh", "The spies", "Balak"], "Taking care of the altar was an honored morning job."]
    ],
    shmini: [
      [1, "A kosher land animal must do which two things?", "Chew its cud and have split hooves", ["Fly and swim", "Have fins and live in a tree", "Roar and have a mane"], "The Torah says a kosher land animal chews its cud and has split hooves."],
      [2, "Why is a pig not kosher?", "It has split hooves but does not chew its cud", ["It is too small", "It lives by water", "It has fins"], "Both signs are needed. A pig has only one of them."],
      [3, "A kosher fish needs what?", "Fins and scales", ["Legs and fur", "A shell only", "Wings"], "Fish that have fins and scales are kosher."],
      [1, "In Shmini, who began the service of the Mishkan?", "Aharon", ["Pharaoh", "Bilam", "Korach"], "Aharon began to serve as kohen gadol in the Mishkan."],
      [2, "What does the word Shmini mean?", "Eighth", ["First", "Fourth", "Twelfth"], "The big opening day of the Mishkan was the eighth day."],
      [3, "Which of these is a kosher land animal?", "A cow", ["A camel", "A horse", "A rabbit"], "A cow both chews its cud and has split hooves."]
    ],
    tazria: [
      [1, "On which day does the Torah say a baby boy has a brit milah?", "The eighth day", ["The first day", "The thirtieth day", "The day he turns three"], "The Torah says the brit milah is on the eighth day."],
      [2, "If someone had a mark on the skin, who examined it?", "A kohen", ["A king of Egypt", "A hunter", "A sailor"], "The kohen examined the mark and told the person what to do."],
      [3, "The rules about a skin mark were there so the camp could do what?", "Stay cared for and know when someone was well", ["Forget the person", "Send every person away forever", "Close the Mishkan"], "The kohen checked the mark so people knew when it was time to return."],
      [1, "Why did sages connect skin marks to our words?", "To remind us to speak kindly and avoid gossip", ["To tell us not to talk at all", "To teach cooking", "To count tents"], "Kind speech keeps our whole community healthy."],
      [2, "What other item besides skin could get a mark checked by a kohen?", "Clothing", ["Clouds", "Water", "Stars"], "The kohen carefully checked spots on garments too."],
      [3, "Which Shabbat celebration sometimes shares a week with Tazria?", "Parshat HaChodesh", ["Shabbat Shirah", "Simchat Torah", "Yom Kippur"], "In the spring we prepare for Pesach and Nisan."]
    ],
    metzora: [
      [1, "When the kohen said a person was well, what could that person do?", "Rejoin the camp", ["Leave the Torah", "Become the king", "Stay outside forever"], "When the person was well, the kohen said they could come back."],
      [2, "The kohen also checked marks on what?", "A house", ["A cloud", "A rainbow", "The sea"], "Sometimes a mark showed up on a house, and the kohen checked that too."],
      [3, "What is the happy idea in Metzora?", "People can heal and come back", ["People must hide", "Houses can never be used", "The camp stays closed"], "Healing is possible. A person who is well returns to the community."],
      [1, "Which birds helped in the healing ceremony in Metzora?", "Two clean little birds", ["Two eagles", "Two owls", "Two ducks"], "One bird was set free to fly back into the open field."],
      [2, "What plant was tied with red string and hyssop during healing?", "Cedar wood", ["Apple branches", "Palm leaves", "Grapes"], "Cedar is tall, reminding people to be humble."],
      [3, "What does our tradition say is the best way to prevent bad speech?", "Think before you speak and share kindness", ["Stay in bed", "Hide your shoes", "Never laugh"], "Positive words lift everyone up!"]
    ],
    "achrei-mot": [
      [1, "Which holy day is the main day in Achrei Mot?", "Yom Kippur", ["Purim", "Chanukah", "Pesach only"], "Achrei Mot teaches about Yom Kippur, the day of coming close to Hashem."],
      [2, "On Yom Kippur, what do we try to do?", "Say sorry and start fresh", ["Build a sukkah", "Read the Esther story only", "Plant a new field"], "Yom Kippur is a day to say sorry and begin again."],
      [3, "Who did the special service on that day?", "The kohen gadol", ["Pharaoh", "A spy", "The king of Moav"], "The kohen gadol served in a special way on Yom Kippur."],
      [1, "What color simple linen clothes did the kohen gadol wear inside the holiest room?", "White", ["Red", "Purple", "Black"], "White stands for purity and a fresh start."],
      [2, "What Hebrew month does Yom Kippur fall in?", "Tishrei", ["Nisan", "Kislev", "Adar"], "Yom Kippur is on the 10th of Tishrei."],
      [3, "What do we read from the Torah on Yom Kippur morning?", "Achrei Mot", ["Bereshit", "Balak", "Miketz"], "Its Yom Kippur lessons still guide us every year."]
    ],
    kedoshim: [
      [1, "Which famous words are in Kedoshim?", "Love your neighbor as yourself", ["Build a tall tower", "Forget the stranger", "Hunt every day"], "The Torah says, love your neighbor as yourself."],
      [2, "What does Kedoshim mean?", "Holy ones", ["Hunters", "Sailors", "Builders only"], "Hashem says the people should be holy."],
      [3, "Kedoshim says weights in the market must be what?", "Honest", ["Hidden", "Extra heavy on purpose", "Different every hour"], "Use honest weights and honest measures. Do not cheat."],
      [1, "How does Kedoshim tell us to treat older people?", "Stand up and show respect", ["Walk away", "Shout loudly", "Laugh at them"], "Respecting elders honors their wisdom and life."],
      [2, "What corner of a farmer's field is left for people in need?", "The corner (pe'ah)", ["The middle", "The fence only", "None of it"], "Sharing from our harvest helps neighbors eat well."],
      [3, "What does Kedoshim warn us NOT to place in front of someone who cannot see?", "A stumbling block", ["A chair", "A flower", "A warm meal"], "It also means never give bad advice that trips someone up."]
    ],
    emor: [
      [1, "Emor lists the special days of the year. A sukkah belongs to which holiday?", "Sukkot", ["Purim", "Chanukah", "Shavuot only"], "On Sukkot we sit in a sukkah. Emor lists that holiday."],
      [2, "Emor says the sukkah helps us remember what?", "Hashem brought the people out of Egypt", ["Yom Kippur", "A market day", "Shabbat only"], "Emor says the people should know that Hashem brought them out of Egypt and had them live in sukkot."],
      [3, "Emor teaches that the holidays are days to do what?", "Come close to Hashem together", ["Forget the calendar", "Work extra hours", "Stay silent all year"], "The holidays are meeting times with Hashem."],
      [1, "Which counting between Pesach and Shavuot is listed in Emor?", "Counting the Omer (49 days)", ["Counting the plagues", "Counting stars", "Counting months"], "Seven full weeks lead from freedom to Torah."],
      [2, "What four plants do we shake on Sukkot in Emor?", "Etrog, lulav, myrtle, and willow", ["Apples, oranges, grapes, and pears", "Wheat, barley, figs, and dates", "Roses, daisies, tulips, and lilies"], "Each plant stands for a different kind of person united together."],
      [3, "What is the very first special day listed in Emor's calendar?", "Shabbat", ["Purim", "Chanukah", "Lag B'Omer"], "Shabbat comes every single week as a gift!"]
    ],
    behar: [
      [1, "In the seventh year, what does the land do?", "It rests", ["It is sold to Egypt", "It is planted day and night", "It becomes a sea"], "The seventh year is shmita. The land rests."],
      [2, "What is the fiftieth year called?", "Yovel", ["Pesach", "Purim", "Chanukah"], "After seven groups of years, the fiftieth year is the Yovel."],
      [3, "Behar teaches the land really belongs to whom?", "Hashem", ["Pharaoh", "The highest bidder only", "No one, so rules do not matter"], "The land is Hashem's. We use it with care and let it rest."],
      [1, "On which mountain were the rules of Behar given?", "Mount Sinai", ["Mount Ararat", "Mount Nevo", "Mount Carmel"], "Behar means 'on the mountain.'"],
      [2, "What instrument rings out on Yom Kippur of the Yovel year?", "A shofar", ["A drum", "A harp", "A bell"], "The shofar announces a fresh beginning for the land and people."],
      [3, "If someone has a hard time paying bills, what does Behar say to do?", "Help them kindly and lend without charging extra", ["Ignore them", "Take their coat", "Send them away"], "Supporting neighbors keeps everyone strong."]
    ],
    bechukotai: [
      [1, "If the people follow Hashem, Bechukotai says the rain will come how?", "In its right time", ["Never", "Only at night once a year", "As snow in the desert every day"], "One blessing is rain at the right time, so the land can grow food."],
      [2, "The blessings in this parsha are for people who do what?", "Follow Hashem's ways", ["Forget the mitzvot", "Leave the land empty of kindness", "Ignore Shabbat"], "Hashem promises care and blessing when the people walk in the mitzvot."],
      [3, "A land that gets rain in its time can grow what?", "Food", ["Only stones", "Salt", "Nothing at all"], "Rain in its time helps the fields grow food for the people."],
      [1, "What peaceful blessing does Bechukotai promise?", "Peace in the land", ["Endless storms", "No trees", "Lonely cities"], "Shalom is one of the greatest blessings in the Torah."],
      [2, "What book of the Torah ends with parshat Bechukotai?", "Vayikra", ["Shemot", "Bamidbar", "Bereshit"], "We finish Vayikra and prepare to start Bamidbar before Shavuot!"],
      [3, "What does 'Walk in My ways' mean in Bechukotai?", "Keep learning and doing mitzvot every day", ["Run a marathon", "Walk in circles", "Climb a tree"], "Learning Torah helps our actions shine."]
    ],
    bamidbar: [
      [1, "What does Bamidbar mean?", "In the desert", ["By the sea", "On the mountain", "In Egypt"], "Bamidbar means in the desert. That is where the people were camped."],
      [2, "What did Moshe do with the people in this parsha?", "He counted them", ["He sent them back to Egypt", "He built boats", "He closed the camp"], "Hashem told Moshe to count the people."],
      [3, "How did the families camp?", "Around the Mishkan, each group with its flag", ["In one long line with no order", "Inside the Aron", "Far from the Mishkan, with no flags"], "The camps sat around the Mishkan. Each group had its own flag."],
      [1, "Which tribe camped closest to the Mishkan to take care of it?", "Levi", ["Yehudah", "Reuven", "Dan"], "The Levites carried the Mishkan when the camp moved."],
      [2, "Which holiday usually comes right around parshat Bamidbar?", "Shavuot", ["Chanukah", "Purim", "Pesach"], "Counting the people prepares us for receiving the Torah!"],
      [3, "Which tribe led the camp out front when they marched?", "Yehudah", ["Binyamin", "Asher", "Gad"], "Yehudah stood on the east side under its banner."]
    ],
    nasso: [
      [1, "The Birkat Kohanim begins with which words?", "May Hashem bless you and keep you", ["Go back to Egypt", "Build a golden calf", "Forget your neighbor"], "The kohanim say, May Hashem bless you and keep you."],
      [2, "Who says this blessing?", "The kohanim", ["Pharaoh", "Bilam", "The spies"], "Hashem told the kohanim to bless the people with these words."],
      [3, "The blessing asks Hashem to do what?", "Bless the people and give them peace", ["Send them away", "Hide from them", "Make them forget the Torah"], "The priestly blessing ends by asking Hashem for peace."],
      [1, "Fun fact: Naso is what kind of record-breaker?", "The longest parsha in the Torah", ["The shortest parsha", "The only parsha with no letters", "The last parsha"], "Naso has 176 verses — the most of any parsha!"],
      [2, "What did the twelve tribal leaders bring to celebrate the Mishkan?", "Matching gifts of dedication", ["Snowballs", "Fishing nets", "Old sandals"], "Every leader gave the exact same gift so no one felt left out."],
      [3, "What word ends the Birkat Kohanim?", "Shalom (peace)", ["Water", "Gold", "Cloud"], "Peace is the container that holds every other blessing."]
    ],
    behaalotecha: [
      [1, "What did Aharon light in this parsha?", "The menorah", ["A bonfire on the sea", "Pharaoh's palace", "A rainbow"], "Aharon lit the lamps of the menorah."],
      [2, "What showed the people when to travel?", "The cloud, and the silver trumpets", ["A talking donkey", "The moon only", "Birds"], "When the cloud lifted, they traveled. The trumpets called them too."],
      [3, "The cloud resting on the Mishkan meant what?", "Hashem was with the people", ["It was time to go back to Egypt", "The Mishkan was empty", "Shabbat was canceled"], "The cloud was a sign that Hashem's presence was there."],
      [1, "What special extra chance did Pesach Sheni give people?", "A second day to celebrate Pesach one month later", ["A second Chanukah", "Two Shabbats a week", "Extra manna on Sunday"], "Hashem loves giving second chances!"],
      [2, "How many silver trumpets did Moshe make?", "Two", ["Seven", "Twelve", "Forty"], "They signaled when to gather and when to march."],
      [3, "How long did the camp kindly wait for Miriam when she was unwell?", "Seven days", ["One hour", "One year", "Forty days"], "They waited because Miriam had waited by the river for baby Moshe."]
    ],
    shlach: [
      [1, "How many spies went to see the land?", "Twelve", ["Two", "Seven", "Forty"], "Moshe sent twelve spies, one from each tribe."],
      [2, "Which two spies trusted Hashem?", "Yehoshua and Calev", ["Bilam and Balak", "Korach and Datan", "Pharaoh and his helper"], "Yehoshua and Calev said, Hashem can bring us into the land."],
      [3, "What huge fruit did the spies carry back?", "Grapes", ["Olives the size of a house", "A pumpkin", "Apples from Sinai"], "They carried a cluster of grapes so big that two people held the pole."],
      [1, "What special fringes on four-cornered garments appear in Shlach?", "Tzitzit", ["Tefillin", "Mezuzah", "Shofar"], "Looking at tzitzit reminds us of Hashem's mitzvot."],
      [2, "What mitzvah of taking a small piece of dough before baking is in Shlach?", "Challah", ["Matzah", "Charoset", "Maror"], "Taking challah turns baking bread into a blessing."],
      [3, "How many days did the spies spend exploring the land?", "Forty", ["Seven", "Ten", "Twelve"], "They spent forty days walking through Canaan."]
    ],
    korach: [
      [1, "What did Korach do?", "He argued with Moshe about who should lead", ["He built the ark", "He blessed the people", "He lit the menorah"], "Korach argued with Moshe and Aharon about leadership."],
      [2, "What happened to Aharon's staff?", "It sprouted flowers and almonds", ["It sank in the sea", "It broke", "It became a trumpet"], "Aharon's staff budded, flowered, and grew almonds. That showed Hashem had chosen him."],
      [3, "The almonds on Aharon's staff showed what?", "Hashem chose Aharon to serve as kohen", ["Korach should be king", "The people should stop Shabbat", "The staff was only a walking stick"], "Hashem made Aharon's staff blossom so everyone could see his choice."],
      [1, "How many wooden staffs were placed inside the Mishkan overnight?", "Twelve", ["Two", "Seven", "Forty"], "One staff came from each tribe."],
      [2, "What lesson does Korach teach us about arguments?", "Listen calmly and argue only to find truth, not to fight", ["Always shout loudest", "Never ask questions", "Take things from others"], "Peace and humility matter most."],
      [3, "Where did Aharon's blossoming staff get kept afterward?", "Near the Aron as a reminder", ["In Pharaoh's palace", "In the sea", "In a tent outside"], "It reminded everyone to respect peace and Hashem's choice."]
    ],
    chukat: [
      [1, "Our Sages teach that a special well traveled with the people. In whose merit?", "Miriam", ["Pharaoh", "Bilam", "Esav"], "Our Sages teach that a well of water went with the people in Miriam's merit. The Torah tells us that after Miriam died, the people had no water."],
      [2, "What did Hashem tell Moshe to do at the rock?", "Speak to the rock", ["Hit the sea", "Build a new ark", "Leave the people"], "Hashem told Moshe to speak to the rock so it would give water."],
      [3, "Water from the rock was there so the people could do what?", "Drink", ["Build a boat", "Fill the Aron", "Put out the menorah forever"], "The people and their animals needed water to drink."],
      [1, "What color was the special cow (parah adumah) in Chukat?", "Red", ["Black", "White", "Spotted"], "Chukat begins with the mitzvah of the red heifer."],
      [2, "What metal shape did Moshe raise on a pole to help people remember Hashem and heal?", "A copper snake", ["A silver star", "A gold crown", "A wooden bird"], "Looking up reminded them to trust Hashem."],
      [3, "Who passed away peacefully on Hor HaHar in Chukat?", "Aharon", ["Noach", "Yaakov", "Yosef"], "His son Elazar became the new Kohen Gadol."]
    ],
    balak: [
      [1, "Who spoke to Bilam on the road?", "His donkey", ["A camel", "Pharaoh", "A spy"], "Hashem opened the donkey's mouth, and she spoke to Bilam."],
      [2, "What did Balak want Bilam to say about the people?", "Unkind words", ["A blessing only", "The Ten Commandments", "A bedtime song"], "Balak wanted Bilam to speak against the people of Israel."],
      [3, "What did Bilam say instead?", "How good are your tents, Yaakov", ["Go back to Egypt", "The tents are empty", "Forget the Torah"], "Hashem put a blessing in Bilam's mouth: How good are your tents, Yaakov."],
      [1, "When do Jews still sing Bilam's words Mah Tovu?", "When entering synagogue in the morning", ["At the end of Pesach", "Only on Purim", "At midnight"], "Mah Tovu opens our morning prayers!"],
      [2, "How many times did Bilam try to curse the people?", "Three times", ["One time", "Seven times", "Ten times"], "Every single time, a blessing came out instead!"],
      [3, "Who blocked the road so Bilam's donkey stopped?", "An angel", ["A lion", "A giant rock", "A river"], "The donkey saw the angel even before Bilam did!"]
    ],
    pinchas: [
      [1, "What did the daughters of Tzelofechad ask for?", "A share of the land for their family", ["A golden calf", "A ship", "To be spies"], "Their father had died, and they asked for the family's share of the land."],
      [2, "What did Hashem answer them?", "Yes. They should receive a share", ["No. Go away", "Only a king can own land", "Ask again in Egypt"], "Hashem told Moshe that the daughters were right and should get a share."],
      [3, "Who did Hashem choose to lead after Moshe?", "Yehoshua", ["Bilam", "Korach", "Balak"], "Hashem told Moshe to place his hands on Yehoshua, the next leader."],
      [1, "How many daughters did Tzelofchad have?", "Five", ["Two", "Three", "Seven"], "Machlah, No'ah, Choglah, Milkah, and Tirtzah spoke up bravely."],
      [2, "What gift did Hashem give Pinchas in this parsha?", "A covenant of peace", ["A gold ship", "A silver harp", "A new tent"], "Pinchas cared deeply about protecting the people."],
      [3, "What calendar list fills the second half of parshat Pinchas?", "The Shabbat and holiday offerings", ["The names of Egypt's kings", "Noach's animals", "The twelve dreams"], "Every festival has its own special reading from Pinchas."]
    ],
    matot: [
      [1, "Reuven and Gad wanted to live on which side of the Jordan?", "The east side", ["Across the sea", "In Egypt", "On a mountain in Sinai"], "They had many animals and asked to settle east of the Jordan."],
      [2, "What did they promise the other tribes?", "We will help you get your land first", ["We will not help", "We will go back to Egypt", "We will hide"], "They promised to go and help the others before they settled down."],
      [3, "Matot teaches that when you make a promise you should do what?", "Keep your word", ["Forget it", "Change it in secret", "Let someone else worry"], "They made a promise to help, and they were expected to keep it."],
      [1, "Which half-tribe joined Reuven and Gad east of the Jordan?", "Half of Menashe", ["Dan", "Asher", "Binyamin"], "They built safe pens for sheep and homes for their families."],
      [2, "What did Moshe gently remind Reuven and Gad to build first — pens for sheep or homes for kids?", "Homes for their little children first!", ["Pens for sheep first", "A tall tower first", "A boat first"], "Family always comes before stuff!"],
      [3, "What does Matot mean?", "Tribes (staffs)", ["Songs", "Rivers", "Tents"], "Matot begins by speaking to the leaders of every tribe."]
    ],
    masei: [
      [1, "What does Masei mean?", "Journeys", ["Songs", "Judges", "Gates"], "Masei means the journeys of the people."],
      [2, "How many stops does the Torah list on the way?", "42", ["7", "10", "12"], "The Torah lists 42 places where the people camped."],
      [3, "A city of refuge was a place to do what?", "Be safe and get a fair hearing after an accident", ["Hide from Shabbat", "Store the manna", "Crown a king"], "If someone hurt a person by accident, the city kept them safe while the case was heard fairly."],
      [1, "How many cities of refuge were set up in the land?", "Six", ["Two", "Ten", "Forty"], "Three on the east side and three on the west side of the Jordan."],
      [2, "What book of the Torah ends with parshat Masei?", "Bamidbar", ["Vayikra", "Shemot", "Devarim"], "When we finish Masei, we get ready to read Devarim!"],
      [3, "Why did the Torah list all 42 places they traveled?", "To remember every step Hashem cared for them", ["To sell maps", "To count rocks", "To hide from birds"], "Looking back helps us say thank you."]
    ],
    devarim: [
      [1, "What does Devarim mean?", "Words", ["Journeys", "Holy ones", "In the desert"], "Devarim means words. These are the words Moshe spoke."],
      [2, "What did Moshe do in this parsha?", "He retold the story of the journey", ["He built a new ark", "He met Pharaoh again", "He counted the stars"], "Moshe began to retell what the people had lived through."],
      [3, "Devarim is which book of the Torah?", "The fifth book", ["The first book", "The second book", "A book of the Prophets"], "Devarim is the fifth and last book of the Torah."],
      [1, "Which sad day always comes right around Shabbat Devarim?", "Tisha B'Av", ["Chanukah", "Purim", "Tu B'Shvat"], "Shabbat Devarim is also called Shabbat Chazon."],
      [2, "What did Moshe encourage Yehoshua to be?", "Strong and brave", ["Quiet and shy", "Fast at running", "Good at sailing"], "Good leaders lift up the next leader."],
      [3, "How did Moshe describe the number of Jewish people in Devarim?", "As many as the stars in the sky", ["As few as three tents", "Smaller than a boat", "Only one family"], "Hashem's promise to Avraham had come true!"]
    ],
    vaetchanan: [
      [1, "What does the word Shema tell us to do?", "Listen", ["Run", "Build", "Forget"], "Shema means listen, or hear. Shema Yisrael, listen Israel."],
      [2, "Which commandments are said again in Vaetchanan?", "The Ten Commandments", ["Only the rules of the ark", "The list of 42 stops", "The names of the spies only"], "Moshe repeats the Ten Commandments for the people."],
      [3, "The Shema says to love Hashem with what?", "All your heart", ["Only your gold", "A loud drum", "Half a heart"], "Love Hashem with all your heart, all your soul, and all your might."],
      [1, "Where does the Shema tell us to place a mezuzah?", "On the doorposts of our homes", ["Under the table", "On the roof", "In our pocket"], "Mezuzot remind us of Hashem every time we walk in and out."],
      [2, "Which special comforting Shabbat always falls on Va'etchanan?", "Shabbat Nachamu (Shabbat of Comfort)", ["Shabbat Shirah", "Shabbat Zakhor", "Shabbat Hagadol"], "Nachamu means 'Be comforted' — it comes right after Tisha B'Av."],
      [3, "What does the Shema say to do with Torah words for children?", "Teach them to your children", ["Hide them in a cave", "Write them on sand", "Save them only for kings"], "Every generation learns and passes Torah along."]
    ],
    eikev: [
      [1, "What does Eikev say to do after you eat and feel full?", "Thank Hashem", ["Forget the meal", "Leave the table sadly", "Hide the food"], "When you have eaten and are full, thank Hashem for the good land."],
      [2, "The seven kinds of food in the land include which sweet one?", "Honey", ["Salt", "Water only", "Sand"], "The special foods include wheat, barley, grapes, figs, pomegranates, olives, and honey."],
      [3, "Eikev says Hashem cared for the people in the desert by giving what?", "Food and clothes that did not wear out", ["A palace", "Ships", "A map of Egypt"], "Their clothes did not wear out, and they had manna to eat."],
      [1, "What prayer after eating bread comes from Eikev?", "Birkat Hamazon (Grace After Meals)", ["Kiddush", "Havdalah", "Kol Nidrei"], "Thanking Hashem after meals builds a grateful heart."],
      [2, "Which of these is one of the Seven Species of Israel?", "Pomegranates", ["Bananas", "Apples", "Oranges"], "Wheat, barley, grapes, figs, pomegranates, olives, and dates!"],
      [3, "What second paragraph of the Shema appears in Eikev?", "Vehayah Im Shamoa", ["Adon Olam", "Hatikvah", "Ein Keloheinu"], "Vehayah Im Shamoa is also written inside every mezuzah."]
    ],
    reeh: [
      [1, "What does Re'eh mean?", "See", ["Hear", "Journey", "Count"], "Re'eh means see. Moshe says, see, I set before you a blessing and a curse."],
      [2, "What does Moshe set before the people at the start of Re'eh?", "A blessing and a curse", ["Only a curse", "A map of the sea", "A golden calf"], "Re'eh says, See, I set before you a blessing and a curse."],
      [3, "Which holiday of booths is named among the festivals?", "Sukkot", ["Purim", "Chanukah", "A new holiday with no name"], "Re'eh tells about Pesach, Shavuot, and Sukkot."],
      [1, "What mitzvah of opening your hand to help poor neighbors is in Re'eh?", "Tzedakah", ["Bikkurim", "Shofar", "Tzitzit"], "Give generously with a happy heart!"],
      [2, "What are the three joyful pilgrimage holidays listed in Re'eh?", "Pesach, Shavuot, and Sukkot", ["Purim, Chanukah, and Tu B'Shvat", "Rosh Hashanah, Yom Kippur, and Lag B'Omer", "Tisha B'Av, Purim, and Shavuot"], "Families traveled together to Jerusalem on these three festivals."],
      [3, "What does Re'eh say to be on every holiday?", "Happy and joyful (sameach)", ["Sleepy", "Quiet all day", "Worry about tomorrow"], "Sharing holiday joy with family and neighbors makes it extra sweet."]
    ],
    shoftim: [
      [1, "What does Shoftim mean?", "Judges", ["Songs", "Tents", "Clouds"], "Shoftim means judges."],
      [2, "What must a judge do?", "Be fair", ["Help only friends", "Take gifts to change the answer", "Ignore the case"], "A judge must not twist justice. Pursue what is fair."],
      [3, "A king of Israel must write for himself what?", "A copy of the Torah", ["A book of wars only", "Pharaoh's laws", "A list of ships"], "The king writes his own copy of the Torah and reads it all his life."],
      [1, "What famous words in Shoftim command us to chase fairness?", "Justice, justice you shall pursue", ["Run fast", "Build tall walls", "Sing loudly"], "Tzedek, tzedek tirdof!"],
      [2, "Which kind of tree does Shoftim tell us NOT to wastefully cut down?", "Fruit trees", ["Plastic trees", "Drawn trees", "Paper trees"], "Bal tashchit teaches us to care for trees and our world."],
      [3, "Which month of reflection usually begins around parshat Shoftim?", "Elul", ["Nisan", "Kislev", "Adar"], "In Elul we hear the shofar and get ready for Rosh Hashanah."]
    ],
    "ki-teitzei": [
      [1, "If you see something your neighbor lost, what should you do?", "Return it", ["Keep it", "Hide it", "Sell it"], "The Torah says to return a lost animal or a lost object."],
      [2, "If you see your neighbor's animal fallen on the road, what should you do?", "Help it get up", ["Walk away", "Add more weight", "Send it to the sea"], "Ki Teitzei says not to hide from an animal that has fallen on the road. Help it up."],
      [3, "Ki Teitzei is full of mitzvot about what?", "Everyday kindness and fairness", ["Building the ark", "The ten plagues", "The dreams of Pharaoh"], "This parsha teaches many everyday ways to be fair and kind."],
      [1, "What safety rail must you build around a flat roof?", "A guardrail (ma'akeh)", ["A slide", "A giant flag", "A fountain"], "Protecting people from falling is a Torah mitzvah."],
      [2, "Which mitzvah asks you to shoo away a mother bird gently before taking eggs?", "Shiluach haken", ["Pe'ah", "Leket", "Shofar"], "It teaches kindness to animals and promises a long life."],
      [3, "Fun fact: Ki Teitzei holds more mitzvot than any other parsha. How many?", "74", ["10", "25", "40"], "Seventy-four everyday mitzvot fill Ki Teitzei!"]
    ],
    "ki-tavo": [
      [1, "What are bikkurim?", "The first fruits, brought in a basket", ["The last snow", "A kind of drum", "A lost sheep"], "Farmers put the first fruits in a basket and brought them to Hashem."],
      [2, "When they brought the basket, what did they say?", "Thank you to Hashem for the land", ["We want to go back to Egypt", "The land is empty", "We forgot the story"], "They told the story of the family and thanked Hashem for the land and the fruit."],
      [3, "The first fruits came from what?", "The land Hashem gave them", ["The sea only", "Egypt's palace", "The ark"], "The fruit grew in the land, and the first of it was a gift of thanks."],
      [1, "What musical instrument led the joyful parade bringing first fruits?", "A flute", ["A trumpet from Egypt", "A whistle", "A gong"], "People sang and played music all the way to Jerusalem!"],
      [2, "How were the very best first fruits marked on the tree?", "With a ribbon or reed tied around them", ["With paint", "With glue", "With a big sign"], "Farmers tied a ribbon around the earliest ripe fruit to remember it."],
      [3, "What quality does bringing bikkurim teach us?", "Gratitude (saying thank you)", ["Jealousy", "Hurry", "Silence"], "Saying thank you helps us notice every good gift."]
    ],
    nitzavim: [
      [1, "What does Nitzavim mean?", "Standing", ["Running", "Sleeping", "Sailing"], "Nitzavim means you are standing. The people stood together."],
      [2, "Who stood there with the grown-ups?", "The children too", ["Only the king", "Only Moshe", "No one else"], "Moshe said everyone stood there, from the leaders to the small children."],
      [3, "The Torah is described as what?", "Close to you, not too hard and far away", ["Hidden across the sea where no one can reach it", "Only for angels", "Too heavy to learn"], "The Torah is not in heaven or across the sea. It is very close to you."],
      [1, "Which big holiday is always right around parshat Nitzavim?", "Rosh Hashanah", ["Pesach", "Purim", "Chanukah"], "We stand together just before the new year begins!"],
      [2, "What wonderful choice does Moshe tell the people to pick?", "Choose life and good", ["Choose gold only", "Choose sleep", "Choose to forget"], "Doing good brings life and blessing."],
      [3, "Where does Moshe say the Torah lives?", "Very close — in our mouth and our heart", ["On the moon", "Under the ocean", "Far across the sea"], "Anyone can learn and live Torah every day."]
    ],
    vayelech: [
      [1, "How old was Moshe in Vayelech?", "120", ["40", "70", "10"], "Moshe said, I am 120 years old today."],
      [2, "Who would lead the people next?", "Yehoshua", ["Bilam", "Korach", "Pharaoh"], "Yehoshua would go with the people into the land."],
      [3, "What did Moshe write?", "The Torah", ["A letter to Pharaoh", "A book of ships", "The dreams of Yosef only"], "Moshe wrote this Torah and gave it to the people to keep and read."],
      [1, "Fun fact: Vayelech is what kind of record-breaker?", "The shortest parsha in the Torah", ["The longest parsha", "The first parsha", "The middle parsha"], "Vayelech has just 30 verses!"],
      [2, "What big gathering every seven years happens in Vayelech?", "Hakhel (everyone gathers to hear Torah)", ["Pesach", "Chanukah", "Yovel"], "Men, women, and children all listened together."],
      [3, "What does Vayelech mean?", "And he went", ["And he stayed", "And he slept", "And he ate"], "Moshe went out to encourage the whole nation."]
    ],
    haazinu: [
      [1, "What does Ha'azinu mean?", "Listen", ["Build", "Count", "Journey"], "Ha'azinu means listen. Moshe called heaven and earth to listen."],
      [2, "What did Moshe teach the people in this parsha?", "A song", ["A new map of Egypt", "How to build an ark", "The names of the cows"], "Moshe spoke a song so the people would remember Hashem's care."],
      [3, "Who did Moshe call to listen to the song?", "The heavens and the earth", ["Only Pharaoh", "Only the fish", "Only the spies"], "He said, listen, heavens, and let the earth hear."],
      [1, "What gentle thing does Moshe compare his Torah words to in Ha'azinu?", "Rain and dew falling on grass", ["Thunderstorms", "Big waves", "Sand"], "Torah helps us grow gently, just like rain helps grass grow."],
      [2, "Which mountain did Hashem tell Moshe to climb at the end of Ha'azinu?", "Mount Nevo", ["Mount Sinai", "Mount Ararat", "Mount Moriah"], "From Mount Nevo, Moshe saw the entire land of Israel."],
      [3, "What animal protects its young with wings in Moshe's song?", "An eagle", ["A snake", "A shark", "A bear"], "The eagle image shows how lovingly Hashem watched over Israel."]
    ],
    "vzot-haberachah": [
      [1, "When do we read V'Zot HaBerachah?", "On Simchat Torah", ["On Purim", "On Tisha B'Av", "On Shmini Atzeret Shabbat"], "In the diaspora, V'Zot HaBerachah is read on Simchat Torah, the day after Shmini Atzeret. The Shabbat reading is the holiday portion in Devarim."],
      [2, "What did Moshe do for the tribes in this parsha?", "He blessed them", ["He sent them back to Egypt", "He counted only the animals", "He closed the book forever"], "Moshe blessed the tribes. We read this on Simchat Torah, the day after Shmini Atzeret."],
      [3, "What did Moshe see at the end?", "The land, from far away", ["The sea splitting again", "A new golden calf", "Egypt's palace"], "Hashem showed Moshe the land. We read this on Simchat Torah, then start the Torah again."],
      [1, "What does V'Zot HaBerachah mean?", "And this is the blessing", ["And this is the journey", "And this is the song", "And this is the tent"], "Moshe gave a special loving blessing to each tribe."],
      [2, "What parsha do we read RIGHT after finishing V'Zot HaBerachah on Simchat Torah?", "Bereshit", ["Shemot", "Noach", "Yitro"], "The circle of Torah reading never stops!"],
      [3, "Who is called a humble and faithful teacher at the end of the Torah?", "Moshe", ["Pharaoh", "Lavan", "Balak"], "The Torah praises Moshe's care for every person."]
    ],
    "rosh-hashanah": [
      [1, "What do we blow on Rosh Hashanah?", "A shofar", ["A silver trumpet from the Mishkan only", "A drum", "A flute"], "On Rosh Hashanah we hear the shofar."],
      [2, "Rosh Hashanah is the start of what?", "The Jewish year", ["Pesach", "The week of Chanukah", "Shabbat only"], "Rosh Hashanah is the new year. We ask Hashem for a good year."],
      [3, "The sound of the shofar helps us do what?", "Wake up and come close to Hashem", ["Forget the day", "Start a race", "Call the animals"], "The shofar is a wake-up call for the new year."],
      [1, "Why do we dip apples in honey on Rosh Hashanah?", "To wish for a sweet new year", ["To remember the flood", "To cool the apples", "Because honey is salty"], "Shana Tova u'Metukah!"],
      [2, "What shape is challah often baked in on Rosh Hashanah?", "Round", ["Square", "Triangle", "Star"], "A round challah stands for the circle of the year."],
      [3, "What greeting do we say to friends on Rosh Hashanah?", "Shana Tova", ["Chag Pesach Sameach", "Purim Sameach", "Mazal Tov only"], "Shana Tova means 'a good year!'"]
    ],
    "yom-kippur": [
      [1, "Yom Kippur is a day to do what?", "Say sorry and start fresh", ["Build a sukkah", "Read the megillah", "Plant trees only"], "On Yom Kippur we say sorry to Hashem and to people."],
      [2, "A good thing to do before Yom Kippur is what?", "Ask a person you hurt to forgive you", ["Hide from your family", "Forget every promise", "Skip the prayers"], "We try to make up with people, not only say words."],
      [3, "The day is about coming back. Come back to whom?", "Hashem", ["Egypt", "A far mountain with no path", "No one"], "Teshuvah means coming back. Hashem wants us close."],
      [1, "What color do many people wear on Yom Kippur?", "White", ["Black", "Orange", "Pink"], "White stands for starting fresh and clean."],
      [2, "Which prophet's story do we read on Yom Kippur afternoon?", "Yonah (Jonah)", ["Noach", "David", "Daniel"], "Yonah teaches that anyone can say sorry and turn around."],
      [3, "What sound marks the very end of Yom Kippur?", "One long blast of the shofar", ["A drum roll", "A bell", "A whistle"], "Then we greet each other happily with the new year ahead!"]
    ],
    sukkot: [
      [1, "On Sukkot, where do we eat and sit?", "In a sukkah", ["In a cave only", "On a boat", "Inside the Aron"], "A sukkah is a hut. We sit there on Sukkot."],
      [2, "Which two plants do we hold with the myrtle and the willow?", "A lulav and an etrog", ["A shofar and a dreidel", "Matzah and maror", "A menorah and a candle only"], "We hold the lulav and the etrog, together with myrtle and willow."],
      [3, "Our Sages teach that the sukkah can remind us of what?", "Clouds of glory that sheltered the people", ["The palace of Pharaoh", "The ark of Noach only", "A market day"], "The Torah says the people lived in sukkot when they left Egypt. Our Sages teach that those sukkot were clouds of glory."],
      [1, "What is the leafy roof of a sukkah called?", "S'chach", ["Challah", "Shofar", "Bimah"], "S'chach lets you peek up at the stars!"],
      [2, "How many sides does a sukkah need at minimum?", "At least two full walls and part of a third", ["Ten walls", "One wall", "No walls at all"], "And the roof must be made of plants that grew from the earth."],
      [3, "What yellow citrus fruit smells sweet on Sukkot?", "Etrog", ["Lemon only", "Banana", "Apple"], "The etrog looks a bit like a bumpy yellow lemon."]
    ],
    "shmini-atzeret": [
      [1, "Shmini Atzeret comes at the end of which holiday?", "Sukkot", ["Pesach", "Purim", "Chanukah"], "After the days of Sukkot comes Shmini Atzeret, a special extra day."],
      [2, "On Shmini Atzeret we begin to pray for what?", "Rain", ["Snow in the sukkah", "A new sea", "More frogs"], "We pray for rain in its time, so the land can drink."],
      [3, "In the diaspora, the next day is Simchat Torah. What do we do then?", "Dance with the Torah and start it again", ["Blow the shofar all night", "Build Noach's ark", "Close the Torah for a year"], "On Shmini Atzeret Shabbat the reading is the holiday portion in Devarim. The next day, Simchat Torah, we read V'Zot HaBerachah, dance, and start the Torah again."],
      [1, "What does Shmini Atzeret mean?", "The Eighth Day of Assembly", ["The First Day of Spring", "The Last Day of Winter", "The Day of Light"], "Hashem loves spending one more joyful day with us!"],
      [2, "Which circles of singing and dancing happen on Simchat Torah?", "Hakafot", ["Seders", "Tashlich", "Omer"], "Seven happy circles around the bimah with the Torah scrolls!"],
      [3, "What prayer for rain starts on Shmini Atzeret?", "Mashiv HaRuach u'Morid HaGeshem", ["Mah Nishtanah", "Maoz Tzur", "Hatikvah"], "We say it all winter long until Pesach."]
    ],
    pesach: [
      [1, "What special bread do we eat on Pesach?", "Matzah", ["Challah with raisins only", "Cake", "Bread that rose all day"], "Matzah is flat bread. It reminds us that the people left Egypt quickly."],
      [2, "Pesach remembers what?", "Leaving Egypt", ["Building the Mishkan only", "The rainbow", "The twelve spies"], "On Pesach we tell how Hashem took us out of Egypt."],
      [3, "At the seder we do what?", "Tell the story", ["Stay silent", "Forget the past", "Only count the stars"], "We tell the story so children can hear it and ask questions."],
      [1, "What book do we read from at the Pesach seder?", "The Haggadah", ["The Megillah", "A cookbook", "A newspaper"], "Haggadah means 'telling' — telling the Exodus story!"],
      [2, "How many questions does the youngest person sing in Mah Nishtanah?", "Four", ["Two", "Seven", "Ten"], "Asking questions is the best part of the Seder!"],
      [3, "What hidden piece of matzah do kids search for at the Seder?", "Afikoman", ["Charoset", "Maror", "Karpas"], "We eat the afikoman as the last bite of the Seder meal."]
    ],
    shavuot: [
      [1, "What do we remember on Shavuot?", "Hashem giving the Torah", ["Noach's rainbow only", "The golden calf", "A harvest of fish"], "Shavuot is the day of the giving of the Torah at Sinai."],
      [2, "Shavuot comes after we count seven weeks from when?", "Pesach", ["Chanukah", "Purim", "Yom Kippur"], "We count seven weeks from Pesach, and then it is Shavuot."],
      [3, "On the first day of Shavuot, the Torah reading is what?", "The Ten Commandments", ["The story of the golden calf only", "A list of ships", "Pharaoh's dream only"], "The Torah reading for the first day of Shavuot is the giving of the Ten Commandments at Sinai."],
      [1, "What kind of tasty food do many families eat on Shavuot?", "Dairy foods like cheesecake and blintzes", ["Matzah balls only", "Hamantaschen", "Latkes"], "Sweet dairy treats remind us Torah is like milk and honey!"],
      [2, "Which Megillah story about kindness do we read on Shavuot?", "Ruth", ["Esther", "Yonah", "Noach"], "Ruth chose to join the Jewish people with love."],
      [3, "How many days do we count from Pesach until Shavuot?", "49 (Shavuot is day 50)", ["7", "10", "40"], "Shavuot means 'Weeks' — seven full weeks!"]
    ],
    general: [
      [1, "How many books are in the Torah?", "Five", ["One", "Twelve", "Twenty-four"], "The Torah has five books: Bereshit, Shemot, Vayikra, Bamidbar, and Devarim."],
      [1, "What is the first book of the Torah?", "Bereshit", ["Devarim", "Esther", "Tehillim"], "We start at the very beginning, in Bereshit."],
      [2, "The Torah is written in which language?", "Hebrew", ["English", "Russian", "Greek"], "The holy Torah is written in Hebrew."],
      [2, "How many tribes came from Yaakov's sons?", "Twelve", ["Two", "Seven", "Forty"], "Yaakov had twelve sons, and they became the twelve tribes."],
      [1, "Shabbat is which day?", "The seventh day", ["The first day", "The third day", "A different day each week"], "Shabbat is the seventh day, the day of rest."],
      [2, "How many nights do we light candles on Chanukah?", "Eight", ["One", "Three", "Forty"], "Chanukah lasts eight nights. We add a light each night."],
      [2, "On Purim we read the story of whom?", "Esther", ["Noach", "Bilam", "Pharaoh"], "The megillah tells how Esther helped save the Jewish people."],
      [3, "On Simchat Torah we do what with the Torah?", "Finish it and start it again", ["Close it for a year", "Bury it", "Send it away"], "We read the last parsha, dance, and begin again at Bereshit."],
      [1, "How many weekly parshiyot are in the entire Torah?", "54", ["12", "40", "100"], "Fifty-four weekly portions take us through the whole year."],
      [2, "What holiday celebrates the New Year for Trees?", "Tu B'Shvat", ["Lag B'Omer", "Purim", "Yom Kippur"], "On Tu B'Shvat we celebrate trees and eat fruits from Israel."],
      [2, "What are the three main Patriarchs (Avot)?", "Avraham, Yitzchak, and Yaakov", ["Moshe, Aharon, and David", "Yosef, Reuven, and Levi", "Noach, Shem, and Cham"], "We remember them at the start of the Amidah."],
      [3, "What ceremony with wine, spices, and a braided candle ends Shabbat?", "Havdalah", ["Kiddush", "Hallel", "Tashlich"], "Havdalah wishes everyone a sweet new week — Shavua Tov!"]
    ]
  });

  root.BB_PARSHA_QUESTIONS = questions;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = questions;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
