/* Torah portions, stories, and holidays. The early levels follow the
   Torah in order, from creation to Moshe's last speeches. The later levels
   ask why things happened, link stories together, and cover mitzvot,
   holidays, and which parsha holds which story. */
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
    item("p1a", 1, "On which day of creation did Hashem make the sun, moon, and stars?", "The fourth day", ["The first day", "The second day", "The sixth day"], "Light came on the first day, but the sun, moon, and stars came on the fourth."),
    item("p1b", 1, "On which day of creation were people made?", "The sixth day", ["The fifth day", "The seventh day", "The first day"], "Land animals and then Adam were made on the sixth day."),
    item("p1c", 1, "What did Hashem create on the very first day?", "Light", ["The sun", "Animals", "Plants"], "Bereishit says: let there be light. The sun came later, on day four."),
    item("p1d", 1, "What did Hashem do on the seventh day?", "Rested", ["Made people", "Made the sea", "Made the stars"], "Hashem rested on the seventh day and made it holy. That is Shabbat."),
    item("p1e", 1, "Which tree were Adam and Chava told not to eat from?", "The Tree of Knowledge of Good and Evil", ["The Tree of Life", "The olive tree", "The date palm"], "They were told not to eat from the Tree of Knowledge of Good and Evil."),
    item("p1f", 1, "Who were the first two sons of Adam and Chava?", "Kayin and Hevel", ["Shem and Cham", "Yaakov and Esav", "Yitzchak and Yishmael"], "Kayin was a farmer and Hevel was a shepherd."),
    item("p1g", 1, "For how many days and nights did the rain fall in Noach's flood?", "40", ["7", "12", "100"], "The rain fell for forty days and forty nights."),
    item("p1h", 1, "Noach sent out a bird that came back with an olive leaf. Which bird?", "A dove", ["A raven", "An eagle", "A sparrow"], "The dove brought back an olive leaf, so Noach knew the water was going down."),
    item("p1i", 1, "What sign did Hashem put in the sky after the flood?", "A rainbow", ["A new star", "A cloud shaped like an ark", "A second moon"], "The rainbow is the sign of Hashem's promise never to flood the whole world again."),
    item("p1j", 1, "In the city of Bavel, what did people try to build up to the sky?", "A tower", ["A pyramid", "A wall", "A ship"], "Hashem mixed up their languages, and they stopped building the Tower of Bavel."),

    item("p2a", 2, "In Lech Lecha, Hashem tells Avram to go where?", "To a land Hashem will show him", ["Back to Egypt", "To the city of Bavel", "Up to Har Sinai"], "Hashem said: go from your land to the land that I will show you."),
    item("p2b", 2, "Avram became Avraham when Hashem added which letter to his name?", "Hey (ה)", ["Yud (י)", "Alef (א)", "Shin (ש)"], "A hey was added to Avram, and Sarai became Sarah."),
    item("p2c", 2, "Three guests visited Avraham's tent. What news did they bring?", "Sarah would have a son", ["A big rain was coming", "A king would visit", "Avraham would move to Egypt"], "They said Sarah would have a son, and she laughed. Yitzchak's name comes from laughing."),
    item("p2d", 2, "Who was Avraham's son with Hagar?", "Yishmael", ["Yitzchak", "Esav", "Lot"], "Yishmael was born to Hagar. Yitzchak was born to Sarah."),
    item("p2e", 2, "How did Eliezer know Rivkah was the right wife for Yitzchak?", "She gave water to him and to all his camels", ["She was the tallest girl", "She sang him a song", "She was wearing a golden crown"], "Eliezer prayed for a girl who would water his camels too, and Rivkah did."),
    item("p2f", 2, "Who were the twin sons of Yitzchak and Rivkah?", "Yaakov and Esav", ["Kayin and Hevel", "Efraim and Menashe", "Moshe and Aharon"], "Esav was born first, and Yaakov was holding his heel."),
    item("p2g", 2, "What did Esav sell to Yaakov for a pot of red stew?", "His birthright", ["His coat", "His sheep", "His tent"], "Esav came in hungry and traded the rights of the firstborn for lentil stew."),
    item("p2h", 2, "What did Yaakov dream about at Beit El?", "A ladder with angels going up and down", ["Seven cows by a river", "A burning bush", "The sun and moon bowing"], "Yaakov saw a ladder reaching to the sky with angels on it."),
    item("p2i", 2, "Which wife did Yaakov love most, the mother of Yosef?", "Rachel", ["Leah", "Rivkah", "Bilhah"], "Yaakov worked for Lavan fourteen years in all to marry Rachel. Her sons were Yosef and Binyamin."),
    item("p2j", 2, "After wrestling with an angel, Yaakov got which new name?", "Yisrael", ["Avraham", "Yehudah", "Levi"], "The angel said his name would be Yisrael, because he struggled and won."),

    item("p3a", 3, "What special gift did Yaakov give Yosef that made his brothers jealous?", "A colorful coat", ["A gold ring", "A sword", "His own flock of sheep"], "Yaakov made Yosef a special coat, the ketonet passim."),
    item("p3b", 3, "In Yosef's second dream, what bowed down to him?", "The sun, the moon, and eleven stars", ["Seven fat cows", "Twelve trees", "Three baskets of bread"], "The sun and moon were like his parents, and the eleven stars were his brothers."),
    item("p3c", 3, "Which brother said not to kill Yosef, but to throw him into a pit?", "Reuven", ["Yehudah", "Shimon", "Levi"], "Reuven planned to come back and rescue Yosef. Later, Yehudah said to sell him."),
    item("p3d", 3, "When Yosef first came to Egypt, whose house did he work in?", "Potifar's", ["Pharaoh's", "The baker's", "Lavan's"], "Yosef was sold to Potifar, an officer of Pharaoh."),
    item("p3e", 3, "In jail, Yosef explained the dreams of which two people?", "Pharaoh's butler and baker", ["Two kings", "Two shepherds", "Two of his brothers"], "The butler got his job back, and the baker did not, just as Yosef said."),
    item("p3f", 3, "What did Pharaoh's dream of seven fat cows and seven thin cows mean?", "Seven years of plenty, then seven years of hunger", ["Seven years of war", "Fourteen years of rain", "Seven kings would rule Egypt"], "Yosef explained it and told Pharaoh to store food during the good years."),
    item("p3g", 3, "Why did Yosef's brothers come down to Egypt?", "To buy food during the famine", ["To find Yosef", "To fight Pharaoh", "To trade their sheep"], "There was famine in Canaan, and only Egypt had stored food."),
    item("p3h", 3, "Which brother did Yosef keep in Egypt until the others brought Binyamin?", "Shimon", ["Reuven", "Levi", "Yehudah"], "Yosef held Shimon so the brothers would have to come back with Binyamin."),
    item("p3i", 3, "Yosef hid his silver cup in whose sack?", "Binyamin's", ["Reuven's", "Yehudah's", "Shimon's"], "Yosef wanted to see if the brothers would protect Binyamin. They did."),
    item("p3j", 3, "What were the names of Yosef's two sons?", "Menashe and Efraim", ["Peretz and Zerach", "Gad and Asher", "Dan and Naftali"], "Yaakov blessed Menashe and Efraim. We still bless boys to be like them."),

    item("p4a", 4, "Who watched baby Moshe's basket floating on the Nile?", "His sister Miriam", ["His brother Aharon", "Pharaoh's daughter", "His father Amram"], "Yocheved put Moshe in the basket, and Miriam watched from far away."),
    item("p4b", 4, "Where did Hashem first speak to Moshe?", "From a bush that burned but did not burn up", ["From the top of Har Sinai", "From inside the Mishkan", "From a cloud over the sea"], "Moshe saw the burning bush while caring for Yitro's sheep."),
    item("p4c", 4, "At the burning bush, what did Moshe's staff turn into?", "A snake", ["A tree", "A sword", "A fish"], "Hashem turned the staff into a snake and back, as a sign for Moshe."),
    item("p4d", 4, "What was the first of the ten plagues?", "Blood", ["Frogs", "Lice", "Darkness"], "The water of the Nile turned to blood."),
    item("p4e", 4, "Which plague came right after frogs?", "Lice", ["Blood", "Boils", "Hail"], "The order begins blood, frogs, lice, wild animals."),
    item("p4f", 4, "Which plague came right before the plague of the firstborn?", "Darkness", ["Locusts", "Hail", "Boils"], "Darkness was the ninth plague, and the firstborn was the tenth."),
    item("p4g", 4, "Why did the Jewish families put lamb's blood on their doorposts?", "So the last plague would pass over their homes", ["To make the doors stronger", "To scare away the frogs", "To show Pharaoh where to find them"], "Hashem passed over the homes marked with blood. That is where the name Pesach, Passover, comes from."),
    item("p4h", 4, "Why do we eat matzah on Pesach?", "The dough had no time to rise when they left Egypt", ["Bread was too expensive in Egypt", "Pharaoh asked them to", "Matzah lasts longer in the desert than bread"], "They left in a hurry, so their bread baked flat."),
    item("p4i", 4, "What happened at the Yam Suf, the Sea of Reeds?", "The sea split and the people walked across on dry land", ["The people built boats", "The sea froze into ice", "Moshe swam across with the tablets"], "The water split, and the people crossed. Then the sea closed over Pharaoh's army."),
    item("p4j", 4, "After crossing the sea, who led the women in song with a drum?", "Miriam", ["Sarah", "Rachel", "Devorah"], "Miriam took a tambourine, and the women danced and sang."),

    item("p5a", 5, "What food fell from the sky for the people in the desert?", "Manna", ["Matzah", "Apples", "Rice"], "Manna came down each morning for forty years."),
    item("p5b", 5, "Why did a double portion of manna fall on Fridays?", "So no one had to gather it on Shabbat", ["Because Friday was a holiday", "To feed the animals too", "Because the people were extra hungry"], "On Shabbat no manna fell, so the Friday portion was doubled."),
    item("p5c", 5, "On which mountain did the people receive the Torah?", "Har Sinai", ["Har Moriah", "Har Nevo", "Har Hermon"], "The whole nation stood at the bottom of Har Sinai."),
    item("p5d", 5, "Which holiday celebrates receiving the Torah?", "Shavuot", ["Sukkot", "Pesach", "Purim"], "Shavuot remembers the giving of the Torah at Har Sinai."),
    item("p5e", 5, "What were the Ten Commandments written on?", "Two stone tablets", ["A long scroll", "Gold plates", "Tree bark"], "Hashem gave Moshe two tablets of stone, the luchot."),
    item("p5f", 5, "While Moshe was up on the mountain, what did some of the people make?", "A golden calf", ["A silver ladder", "A stone tower", "A wooden ark"], "They thought Moshe was not coming back, and they made a golden calf."),
    item("p5g", 5, "What did Moshe do when he came down and saw the golden calf?", "He broke the tablets", ["He split the sea", "He built a sukkah", "He hid in a cave"], "Moshe threw down the tablets and broke them. Later he brought a second set."),
    item("p5h", 5, "Each time Moshe went up Har Sinai to get the tablets, how many days did he stay?", "40", ["7", "10", "12"], "Moshe stayed on the mountain forty days and forty nights."),
    item("p5i", 5, "Which of these is one of the Ten Commandments?", "Honor your father and your mother", ["Eat matzah on Pesach", "Build a sukkah", "Light Chanukah candles"], "Honoring parents is the fifth of the Ten Commandments."),
    item("p5j", 5, "Who was Moshe's father-in-law, who told him to choose judges to help him?", "Yitro", ["Lavan", "Aharon", "Kalev"], "Yitro saw Moshe judging alone all day and suggested helpers. A whole parsha is named for him."),

    item("p6a", 6, "What was the holy tent the people carried through the desert called?", "The Mishkan", ["The Beit Hamikdash", "The sukkah", "The tent of meeting in Egypt"], "The Mishkan could be taken apart and carried wherever they traveled."),
    item("p6b", 6, "What was kept inside the Aron, the holy ark?", "The tablets with the Ten Commandments", ["The golden calf", "Yosef's coat", "Noach's olive leaf"], "The Aron held the luchot, the tablets."),
    item("p6c", 6, "Who was the master artist chosen to build the Mishkan?", "Betzalel", ["Korach", "Yehoshua", "Bilaam"], "Hashem filled Betzalel with wisdom to make the Mishkan and its vessels."),
    item("p6d", 6, "Who was the first Kohen Gadol, the High Priest?", "Aharon", ["Moshe", "Yehoshua", "Pinchas"], "Aharon, Moshe's brother, was the first Kohen Gadol."),
    item("p6e", 6, "How many spies did Moshe send to look at the land of Canaan?", "12", ["2", "7", "10"], "One spy went from each of the twelve tribes."),
    item("p6f", 6, "Which two spies gave a good report about the land?", "Yehoshua and Kalev", ["Moshe and Aharon", "Reuven and Shimon", "Korach and Datan"], "Ten spies were afraid. Only Yehoshua and Kalev said the people could go in."),
    item("p6g", 6, "The spies came back carrying a fruit so big two men needed a pole. What was it?", "A cluster of grapes", ["A watermelon", "A pumpkin", "A coconut"], "They also brought pomegranates and figs."),
    item("p6h", 6, "After the spies' bad report, how many years did the people wander in the desert?", "40", ["7", "12", "70"], "One year for each of the forty days the spies were in the land."),
    item("p6i", 6, "Who led a rebellion against Moshe and Aharon, and was swallowed by the earth?", "Korach", ["Bilaam", "Pharaoh", "Lavan"], "The earth opened and swallowed Korach and his followers."),
    item("p6j", 6, "Each tribe's leader left a staff in the Mishkan. Whose staff grew almonds?", "Aharon's", ["Korach's", "Yehoshua's", "Kalev's"], "Aharon's staff blossomed and grew almonds, showing that Hashem chose him."),

    item("p7a", 7, "King Balak sent Bilaam to curse the Jewish people. What happened instead?", "Bilaam blessed them", ["Bilaam cursed them", "Bilaam ran away", "Bilaam became their king"], "Every time Bilaam opened his mouth to curse, a blessing came out, like Mah tovu."),
    item("p7b", 7, "On the road, who spoke to Bilaam?", "His donkey", ["His camel", "A lion", "A snake"], "The donkey saw an angel blocking the road and spoke to Bilaam."),
    item("p7c", 7, "Why was Moshe not allowed to enter the land of Israel?", "He hit the rock instead of speaking to it", ["He broke the tablets", "He was too old to walk", "He did not want to go"], "Hashem told Moshe to speak to the rock for water, but Moshe hit it."),
    item("p7d", 7, "After Miriam died, what did the people suddenly run out of?", "Water", ["Manna", "Gold", "Wood"], "The Torah tells of Miriam's death, and right after, there was no water."),
    item("p7e", 7, "From which mountain did Moshe see the land before he died?", "Har Nevo", ["Har Sinai", "Har Moriah", "Har Carmel"], "Hashem showed Moshe the whole land from the top of Har Nevo."),
    item("p7f", 7, "What does the Shema say?", "Hear, O Israel: Hashem is our G-d, Hashem is One", ["In the beginning G-d created the heavens and the earth", "These are the names of the children of Israel", "Let there be light"], "The Shema says Hashem is One. We say it morning and night."),
    item("p7g", 7, "In which book of the Torah is the Shema?", "Devarim", ["Bereishit", "Shemot", "Vayikra"], "The Shema is in Devarim, in Moshe's speeches."),
    item("p7h", 7, "What is written on the parchment inside a mezuzah?", "The Shema and the paragraph after it", ["The Ten Commandments", "The names of the twelve tribes", "The family's names"], "A mezuzah holds the Shema and Vehayah im shamoa, from Devarim."),
    item("p7i", 7, "Where does the Torah say to put a mezuzah?", "On the doorposts of your house", ["On the roof", "Under your pillow", "On the kitchen table"], "The Shema says: write them on the doorposts of your house and your gates."),
    item("p7j", 7, "Most of the book of Devarim is made of what?", "Moshe's last speeches to the people", ["The story of creation", "The plagues in Egypt", "Laws for the Kohanim only"], "Moshe spoke to the people before they entered the land."),

    item("p8a", 8, "Why do we sit in a sukkah on Sukkot?", "To remember the huts the people lived in during the desert", ["Because houses were too hot", "To hide from Pharaoh", "To celebrate the giving of the Torah"], "The Torah says we live in sukkot so we remember how Hashem sheltered us in the desert."),
    item("p8b", 8, "What are the four species we hold on Sukkot?", "Lulav, etrog, hadassim, and aravot", ["Lulav, etrog, apple, and honey", "Matzah, maror, charoset, and karpas", "Wheat, barley, grapes, and figs"], "The palm, citron, myrtle, and willow are the arba minim."),
    item("p8c", 8, "Why do we light candles for eight nights on Chanukah?", "A tiny jar of oil lasted for eight days", ["The Maccabees fought for eight days", "There were eight Maccabee brothers", "The Beit Hamikdash had eight doors"], "There was oil for one day, but the menorah burned for eight."),
    item("p8d", 8, "Which of Mattityahu's sons led the Maccabees in battle?", "Yehudah", ["Mordechai", "Shimshon", "David"], "Yehudah HaMaccabi led the small army against the Greeks."),
    item("p8e", 8, "On Purim, whose evil plan did Esther and Mordechai stop?", "Haman's", ["Achashverosh's", "Pharaoh's", "Balak's"], "Haman wanted to destroy the Jews, but Esther spoke to the king."),
    item("p8f", 8, "Rosh Hashanah is the start of what?", "The Jewish new year", ["The counting of the Omer", "The eight days of Chanukah", "The wheat harvest"], "Rosh Hashanah means head of the year."),
    item("p8g", 8, "What is Yom Kippur a day for?", "Fasting and asking forgiveness", ["A big holiday feast", "Building the sukkah", "Giving mishloach manot"], "On Yom Kippur we fast, pray, and ask Hashem to forgive us."),
    item("p8h", 8, "On Simchat Torah, what happens with the Torah reading?", "We finish Devarim and start Bereishit again", ["We read only the Ten Commandments", "We read the Megillah", "We stop reading for a year"], "The cycle never ends. We finish and start again on the same day."),
    item("p8i", 8, "Which holiday has a Seder with four questions?", "Pesach", ["Sukkot", "Shavuot", "Chanukah"], "At the Pesach Seder, the youngest asks Mah nishtanah."),
    item("p8j", 8, "For how many days do we count the Omer, from Pesach until Shavuot?", "49", ["40", "50", "7"], "We count seven weeks, 49 days. Shavuot is on the fiftieth day."),

    item("p9a", 9, "Yosef rose to power in Pharaoh's palace. Which later leader grew up in a Pharaoh's palace?", "Moshe", ["Yehoshua", "Aharon", "Kalev"], "Pharaoh's daughter raised Moshe in the palace."),
    item("p9b", 9, "Noach's ark and baby Moshe's basket share the same Hebrew word. What is it?", "Teivah", ["Mishkan", "Sukkah", "Aron"], "Both are called a teivah. Each one floated and saved a life that would matter for the world."),
    item("p9c", 9, "Yaakov tricked his father to get a blessing. Who later tricked Yaakov by switching Rachel with Leah?", "Lavan", ["Esav", "Yitzchak", "Eliezer"], "Lavan gave Yaakov Leah instead of Rachel, a trick a lot like Yaakov's own."),
    item("p9d", 9, "When the brothers bowed to Yosef in Egypt, which of his dreams came true?", "The sheaves of wheat bowing to his sheaf", ["The seven fat cows", "The ladder with angels", "The butler's vine"], "Years earlier, Yosef dreamed his brothers' sheaves bowed down to his."),
    item("p9e", 9, "Avraham asked Hashem to spare a wicked city if enough good people lived there. Which city?", "Sodom", ["Bavel", "Egypt", "Ninveh"], "Avraham asked about fifty, then down to ten good people in Sodom."),
    item("p9f", 9, "What connects Pesach to Shavuot?", "Counting the Omer, from leaving Egypt to getting the Torah", ["Eating matzah on both", "Sitting in a sukkah", "Lighting a menorah"], "Freedom from Egypt led to receiving the Torah seven weeks later."),
    item("p9g", 9, "On Chanukah, the Maccabees rededicated which building?", "The Beit Hamikdash in Yerushalayim", ["The Mishkan in the desert", "A synagogue in Egypt", "The Tower of Bavel"], "Chanukah means dedication. They cleaned the Beit Hamikdash and lit its menorah."),
    item("p9h", 9, "Which two holidays are not from the Torah, but from later in Jewish history?", "Purim and Chanukah", ["Pesach and Shavuot", "Sukkot and Shavuot", "Rosh Hashanah and Yom Kippur"], "Purim comes from the book of Esther. Chanukah comes from the time of the Maccabees."),
    item("p9i", 9, "Why did Yaakov's whole family move down to Egypt?", "There was famine in Canaan, and Yosef could feed them", ["Pharaoh made them slaves", "They wanted to see the pyramids", "Esav chased them out"], "Yosef sent for his father, and Pharaoh gave them the land of Goshen."),
    item("p9j", 9, "During the plague of darkness, what was it like in the homes of the Jewish people?", "They had light", ["It was dark there too", "It was full of frogs", "It was cold and snowy"], "The Torah says all the children of Israel had light in their homes."),

    item("p10a", 10, "How many mitzvot are in the Torah?", "613", ["10", "248", "365"], "There are 613: 248 do mitzvot and 365 do-not mitzvot."),
    item("p10b", 10, "The mitzvah of pe'ah means leaving what for the poor?", "The corners of your field", ["Your oldest sheep", "One coin each week", "The top of your challah"], "A farmer does not harvest the corners, so the poor can gather there."),
    item("p10c", 10, "Why does the Torah say to leave behind a bundle of grain you forgot in the field?", "So the poor, the stranger, the orphan, and the widow can take it", ["So birds have something to eat", "So the field can rest", "So you remember to come back"], "This mitzvah is called shichechah, forgetting."),
    item("p10d", 10, "The Torah promises a long life for which mitzvah?", "Sending away a mother bird before taking her eggs", ["Building a sukkah", "Saying the Shema", "Eating matzah"], "Shiluach haken comes with the promise of a long life. So does honoring parents."),
    item("p10e", 10, "In which parsha does Yosef finally tell his brothers, I am Yosef?", "Vayigash", ["Vayeshev", "Miketz", "Vayechi"], "Vayigash begins when Yehudah steps up to protect Binyamin, and Yosef can't hold back."),
    item("p10f", 10, "In which parsha are the Ten Commandments first given?", "Yitro", ["Bo", "Beshalach", "Mishpatim"], "The parsha named for Moshe's father-in-law holds the Ten Commandments."),
    item("p10g", 10, "In which parsha are the last three plagues and the first Pesach?", "Bo", ["Va'era", "Beshalach", "Shemot"], "Bo has locusts, darkness, and the firstborn, and then the Pesach lamb."),
    item("p10h", 10, "In which parsha do the twelve spies go into the land?", "Shelach", ["Korach", "Chukat", "Balak"], "Shelach means send, as in send men to scout the land."),
    item("p10i", 10, "In which parsha is the Shema?", "Va'etchanan", ["Devarim", "Ekev", "Re'eh"], "Va'etchanan has the Shema and the Ten Commandments told again."),
    item("p10j", 10, "Which parsha is read on Simchat Torah to finish the Torah?", "V'Zot HaBerachah", ["Bereishit", "Ha'azinu", "Nitzavim"], "V'Zot HaBerachah has Moshe's last blessing. Then we start Bereishit again.")
  ];

  root.Q_PARSHA = items;
  if (typeof module !== "undefined" && module.exports) module.exports = items;
})(typeof globalThis !== "undefined" ? globalThis : this);
