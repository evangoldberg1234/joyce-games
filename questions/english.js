/* English: spelling, homophones, grammar, punctuation, and revision.
   Level 1 starts near 3rd grade; level 10 reaches about 6th grade.
   One choice is the standard written form. */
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
    item("e1a", 1, "Choose the correct spelling of the word for a person you like and trust.", "friend", ["freind", "frend", "frein"], "Friend is f-r-i-e-n-d. Remember: a friend to the end."),
    item("e1b", 1, "Choose the correct spelling: We go to ___ five days a week.", "school", ["skool", "scool", "schol"], "School starts with s-c-h and has two o's."),
    item("e1c", 1, "Which word fits? I have ___ cats and one dog.", "two", ["to", "too", "tow"], "Two is the number 2."),
    item("e1d", 1, "Which sentence has a verb that matches its subject?", "The birds sing every morning.", ["The birds sings every morning.", "The bird sing every morning.", "The birds singing every morning."], "Birds is plural, so the verb is sing."),
    item("e1e", 1, "What is the past tense of run?", "ran", ["runned", "runs", "running"], "Run is irregular. Yesterday I ran."),
    item("e1f", 1, "Which word is a noun in: The happy girl jumped?", "girl", ["happy", "jumped", "the"], "A noun names a person, place, or thing. Girl is a person."),
    item("e1g", 1, "Which spelling is the plural of box?", "boxes", ["boxs", "boxies", "box's"], "Words ending in x add -es: boxes."),
    item("e1h", 1, "Which question ends with the right punctuation?", "Where are my shoes?", ["Where are my shoes.", "Where are my shoes!", "where are my shoes"], "A question starts with a capital letter and ends with a question mark."),
    item("e1i", 1, "Choose the correct spelling of the number that comes after eleven.", "twelve", ["twelf", "twelv", "tweleve"], "Twelve is t-w-e-l-v-e."),
    item("e1j", 1, "Which word fits? The dog wagged ___ tail.", "its", ["it's", "its'", "it is"], "Its with no apostrophe shows the tail belongs to the dog."),

    item("e2a", 2, "What is the past tense of catch?", "caught", ["catched", "cought", "catchd"], "Catch is irregular. Yesterday I caught the ball."),
    item("e2b", 2, "Which word fits? The kids hung ___ coats on the hooks.", "their", ["there", "they're", "thier"], "Their shows the coats belong to the kids."),
    item("e2c", 2, "What is the plural of city?", "cities", ["citys", "cityes", "cities'"], "When a consonant comes before y, change y to i and add -es."),
    item("e2d", 2, "Which word is the verb in: Maya quickly painted a bird?", "painted", ["quickly", "bird", "Maya"], "A verb shows the action. Painted is what Maya did."),
    item("e2e", 2, "Choose the correct spelling of the word that means to understand or be sure of.", "know", ["kno", "knoe", "nowe"], "Know has a silent k: k-n-o-w."),
    item("e2f", 2, "Which sentence uses capital letters correctly?", "On Monday we visited Chicago.", ["on Monday we visited chicago.", "On monday we visited Chicago.", "On Monday We visited chicago."], "Capitalize the first word, days of the week, and names of places."),
    item("e2g", 2, "Which word fits? The soup is ___ hot to eat right now.", "too", ["to", "two", "tow"], "Too means more than is wanted."),
    item("e2h", 2, "Choose the correct spelling of the day after Tuesday.", "Wednesday", ["Wensday", "Wednsday", "Wendesday"], "Wednesday has a silent d: W-e-d-n-e-s-d-a-y."),
    item("e2i", 2, "What is the plural of mouse?", "mice", ["mouses", "mices", "meese"], "Mouse is irregular. One mouse, two mice."),
    item("e2j", 2, "What is the past tense of bring?", "brought", ["bringed", "brang", "brung"], "Bring is irregular. Yesterday I brought my lunch."),

    item("e3a", 3, "Choose the correct spelling of the joint in the middle of your leg.", "knee", ["nee", "kne", "gnee"], "Knee has a silent k: k-n-e-e."),
    item("e3b", 3, "Choose the correct spelling: Yesterday I ___ a letter to Grandma.", "wrote", ["rote", "wroat", "roate"], "Wrote, the past of write, keeps the silent w."),
    item("e3c", 3, "Which word fits? ___ going to the park after lunch.", "They're", ["Their", "There", "Thier"], "They're is short for they are."),
    item("e3d", 3, "Which sentence shows that the bike belongs to one girl?", "The girl's bike is red.", ["The girls bike is red.", "The girls' bike is red.", "The girl'bike is red."], "For one owner, add apostrophe s: girl's."),
    item("e3e", 3, "What is the past tense of teach?", "taught", ["teached", "tought", "taughted"], "Teach is irregular. Last year she taught math."),
    item("e3f", 3, "Which word is the adjective in: The tiny kitten slept?", "tiny", ["kitten", "slept", "the"], "An adjective describes a noun. Tiny describes the kitten."),
    item("e3g", 3, "What is the plural of leaf?", "leaves", ["leafs", "leafes", "leavs"], "Many words ending in f change to v and add -es: leaves."),
    item("e3h", 3, "Which sentence has correct subject-verb agreement?", "My brother and I are friends.", ["My brother and I is friends.", "My brother and I am friends.", "My brother and I be friends."], "My brother and I is two people, so the verb is are."),
    item("e3i", 3, "Choose the correct spelling of the number 40.", "forty", ["fourty", "fortey", "fourtey"], "Four has a u, but forty does not: f-o-r-t-y."),
    item("e3j", 3, "Which word fits? The cat licked ___ paw clean.", "its", ["it's", "its'", "it is"], "Its, with no apostrophe, shows the paw belongs to the cat."),

    item("e4a", 4, "Choose the correct spelling: Our family went on ___ to the beach.", "vacation", ["vacasion", "vakation", "vacashun"], "The ending that sounds like shun is often spelled -tion."),
    item("e4b", 4, "Which word fits? Is this ___ backpack on the floor?", "your", ["you're", "yore", "youre"], "Your shows the backpack belongs to you."),
    item("e4c", 4, "Which word fits? ___ going to love this book!", "You're", ["Your", "Youre", "Yore"], "You're is short for you are."),
    item("e4d", 4, "Which word is the adverb in: The turtle moved slowly across the road?", "slowly", ["turtle", "moved", "road"], "An adverb tells how. Slowly tells how the turtle moved."),
    item("e4e", 4, "Which sentence uses commas correctly in a list?", "We packed apples, cheese, and crackers.", ["We packed, apples cheese and crackers.", "We packed apples cheese, and crackers.", "We, packed apples, cheese and crackers."], "Commas separate the items in a list."),
    item("e4f", 4, "Choose the correct spelling: I ___ you will win the race.", "believe", ["beleive", "belive", "beleve"], "I before e except after c: believe."),
    item("e4g", 4, "Which sentence shows that the toys belong to many children?", "The children's toys were everywhere.", ["The childrens' toys were everywhere.", "The childrens toys were everywhere.", "The children toy's were everywhere."], "Children is already plural, so add apostrophe s: children's."),
    item("e4h", 4, "Which word best joins these: I wanted to play outside, ___ it was raining.", "but", ["and", "so", "because"], "But shows a contrast between wanting to play and the rain."),
    item("e4i", 4, "What is the past tense of freeze?", "froze", ["freezed", "frozed", "freezd"], "Freeze is irregular. The pond froze last night."),
    item("e4j", 4, "Choose the correct spelling: Please be ___ in the library.", "quiet", ["quite", "quiat", "qiet"], "Quiet means silent. Quite means very."),

    item("e5a", 5, "Choose the correct spelling of the word that means right away.", "immediately", ["imediately", "immediatly", "immedietly"], "Immediately has a double m and keeps the e: im-medi-ate-ly."),
    item("e5b", 5, "Which word fits? ___ turn is it to feed the fish?", "Whose", ["Who's", "Whos", "Whose'"], "Whose asks who something belongs to."),
    item("e5c", 5, "Which word fits? ___ coming to the party tonight?", "Who's", ["Whose", "Whos", "Who'se"], "Who's is short for who is."),
    item("e5d", 5, "Which word is the preposition in: The cat hid under the porch?", "under", ["cat", "hid", "porch"], "A preposition shows where something is. Under tells where the cat hid."),
    item("e5e", 5, "Which line of dialogue is punctuated correctly?", "\"Let's go,\" said Ari.", ["\"Let's go\" said Ari.", "\"Let's go,\" said Ari", "Let's go, \"said Ari.\""], "The comma goes inside the quotation marks, and the sentence ends with a period."),
    item("e5f", 5, "Choose the correct spelling of something unexpected, like a party you did not know about.", "surprise", ["suprise", "surprize", "serprise"], "Surprise has an r after the u: s-u-r-p-r-i-s-e."),
    item("e5g", 5, "Choose the correct spelling: We watched a nature show on ___.", "television", ["televition", "televishun", "televison"], "Television ends in -sion."),
    item("e5h", 5, "Which word is the pronoun in: Lena gave them a snack?", "them", ["Lena", "gave", "snack"], "A pronoun takes the place of a noun. Them stands for some people."),
    item("e5i", 5, "A run-on sentence joins two sentences with no punctuation. Which one is a run-on?", "I finished my homework I went outside to play.", ["I finished my homework, and I went outside to play.", "After I finished my homework, I went outside to play.", "I finished my homework. Then I went outside to play."], "Two complete thoughts are jammed together with nothing between them."),
    item("e5j", 5, "Which word fits? Yesterday we ___ across the whole pool.", "swam", ["swimmed", "swum", "swimed"], "Swim, swam, have swum. With yesterday and no helper verb, use swam."),

    item("e6a", 6, "Which word fits? The cold weather will ___ the garden.", "affect", ["effect", "afect", "effekt"], "Affect is usually the verb. It means to change or influence."),
    item("e6b", 6, "Which word fits? The medicine had a calming ___ on the puppy.", "effect", ["affect", "efect", "affekt"], "Effect is usually the noun. It means the result."),
    item("e6c", 6, "Choose the correct spelling: Did you ___ my letter?", "receive", ["recieve", "receeve", "resieve"], "After c, write ei: receive."),
    item("e6d", 6, "Which sentence uses then and than correctly?", "We ate, and then we read, because reading is more fun than TV.", ["We ate, and than we read, because reading is more fun then TV.", "We ate, and then we read, because reading is more fun then TV.", "We ate, and than we read, because reading is more fun than TV."], "Then tells when. Than compares."),
    item("e6e", 6, "What is the best way to combine: The puppy was tired. The puppy fell asleep.", "The tired puppy fell asleep.", ["The puppy was tired the puppy fell asleep.", "The puppy, tired, the puppy fell asleep.", "Tired was the puppy asleep fell."], "Move the describing word in front of puppy and say puppy only once."),
    item("e6f", 6, "Choose the correct spelling of a building full of books you can borrow.", "library", ["libary", "liberry", "librery"], "Library has two r's: l-i-b-r-a-r-y."),
    item("e6g", 6, "Which sentence uses a comma correctly after an opening word?", "However, the game was canceled.", ["However the game, was canceled.", "However the game was, canceled.", "However the, game was canceled."], "Put a comma after an opening word such as however."),
    item("e6h", 6, "Which verb fits? Neither the cat nor the dogs ___ hungry.", "are", ["is", "am", "be"], "With neither and nor, the verb matches the closer subject. Dogs is plural, so are."),
    item("e6i", 6, "Choose the correct spelling of the second month of the year.", "February", ["Febuary", "Febrary", "Feburary"], "February has an r after the b: F-e-b-r-u-a-r-y."),
    item("e6j", 6, "What is the past tense of lead, as in lead the way?", "led", ["leaded", "lead", "ledd"], "Yesterday she led the way. Lead, the metal, is a different word."),

    item("e7a", 7, "Which sentence shows a meeting held by two teachers?", "The two teachers' meeting ran late.", ["The two teacher's meeting ran late.", "The two teachers meeting ran late.", "The two teachers's meeting ran late."], "For a plural that ends in s, add only an apostrophe: teachers'."),
    item("e7b", 7, "Choose the correct spelling: Is it ___ to bring a coat?", "necessary", ["neccessary", "necesary", "neccesary"], "One c and two s's: a shirt has one collar and two sleeves."),
    item("e7c", 7, "Which sentence avoids a double negative?", "I don't have any homework.", ["I don't have no homework.", "I don't got no homework.", "I haven't got no homework."], "Use only one negative word. Don't plus any is correct."),
    item("e7d", 7, "Which word fits? Mom took Leo and ___ to the zoo.", "me", ["I", "myself", "mine"], "Take Leo out and you would say Mom took me, so me is correct."),
    item("e7e", 7, "Which question in dialogue is punctuated correctly?", "\"Are you ready?\" asked Dad.", ["\"Are you ready\"? asked Dad.", "\"Are you ready,\" asked Dad?", "Are you ready? \"asked Dad.\""], "The question mark belongs inside the quotation marks with the question."),
    item("e7f", 7, "Which one is a complete sentence, not a fragment?", "When the bell rang, everyone cheered.", ["When the bell rang.", "Because everyone cheered.", "After the loud bell."], "A complete sentence has a subject and verb and finishes the thought."),
    item("e7g", 7, "What is the past tense of think?", "thought", ["thinked", "thougt", "thawt"], "Think is irregular: think, thought."),
    item("e7h", 7, "Which joining word shows a choice?", "or", ["but", "so", "because"], "Or gives a choice: juice or milk."),
    item("e7i", 7, "What part of speech is quickly in: She quickly solved the puzzle?", "adverb", ["adjective", "noun", "verb"], "Quickly tells how she solved it, so it is an adverb."),
    item("e7j", 7, "What is the best revision of: Me and him went to the store?", "He and I went to the store.", ["Him and me went to the store.", "Me and he went to the store.", "Him and I went to the store."], "Subjects use he and I, and it is polite to name yourself last."),

    item("e8a", 8, "Which word fits? Please ___ the book on the table.", "lay", ["lie", "lain", "lays"], "Lay means to put something down. Lie means to rest yourself."),
    item("e8b", 8, "Which word fits? Everyone came ___ Sam, who was sick.", "except", ["accept", "expect", "excess"], "Except means leaving out. Accept means to take or agree to."),
    item("e8c", 8, "Choose the correct spelling: The ___ outside was below freezing.", "temperature", ["temperture", "tempreture", "temprature"], "Temperature has four syllables: tem-per-a-ture."),
    item("e8d", 8, "Which sentence uses a semicolon correctly?", "I love to read; my brother loves to draw.", ["I love; to read my brother loves to draw.", "I love to read; and my brother loves to draw.", "I love to read my; brother loves to draw."], "A semicolon joins two complete sentences without a joining word."),
    item("e8e", 8, "Which verb fits? Each of the puppies ___ a name.", "has", ["have", "having", "are having"], "Each means each one, which is singular, so the verb is has."),
    item("e8f", 8, "Which word fits? Of the three runners, Ella was the ___.", "fastest", ["faster", "most fastest", "more fast"], "Comparing three or more uses -est: fastest."),
    item("e8g", 8, "What is the best revision of: The movie was good, it was too long?", "The movie was good, but it was too long.", ["The movie was good it was too long.", "The movie was good, it, was too long.", "The movie good, was too long."], "A comma alone cannot join two sentences. Add but."),
    item("e8h", 8, "Choose the correct spelling: Keep the white clothes and the colors ___.", "separate", ["seperate", "separete", "seprate"], "There is a rat in separate: sep-a-rat-e."),
    item("e8i", 8, "Which word is the conjunction in: We stayed inside because it was snowing?", "because", ["stayed", "inside", "snowing"], "Because joins the two parts and gives the reason."),
    item("e8j", 8, "Which sentence is clearest?", "Wagging its tail, the dog greeted us at the door.", ["Wagging its tail, we were greeted by the dog.", "We greeted, wagging its tail, the dog at the door.", "The door greeted us, wagging its tail."], "Wagging its tail must sit right next to the dog, who is doing the wagging."),

    item("e9a", 9, "Which word fits? The team celebrated ___ big victory.", "its", ["it's", "their's", "its'"], "A team is one group, so it takes its, which shows belonging."),
    item("e9b", 9, "Choose the correct spelling: The scientist did an ___ with magnets.", "experiment", ["expirement", "experament", "exparement"], "Experiment is ex-per-i-ment."),
    item("e9c", 9, "Which question is written correctly?", "To whom did you give the letter?", ["To who did you give the letter?", "Whom is at the door?", "Whom gave you the letter?"], "Use whom after a word like to. Use who for the one doing the action."),
    item("e9d", 9, "Which sentence uses quotation marks and commas correctly?", "\"After lunch,\" Ms. Cohen said, \"we will start the test.\"", ["\"After lunch\" Ms. Cohen said \"we will start the test.\"", "\"After lunch,\" Ms. Cohen said, \"We will start the test.\"", "After lunch, \"Ms. Cohen said, we will start the test.\""], "When a quote is split in the middle of one sentence, the second part starts with a lowercase letter."),
    item("e9e", 9, "Which sentence is in the passive voice?", "The cake was eaten by the kids.", ["The kids ate the cake.", "The kids will eat cake.", "The kids are eating the cake."], "In the passive voice, the thing acted on comes first: the cake was eaten."),
    item("e9f", 9, "Which word fits? If I ___ a bird, I would fly over the ocean.", "were", ["was", "am", "be"], "For a wish or something not real, use were: if I were."),
    item("e9g", 9, "Choose the correct spelling: The patient was awake and ___ after the surgery.", "conscious", ["concious", "conshus", "consious"], "Conscious has sc in the middle: con-scious."),
    item("e9h", 9, "What is the subject of: Under the bridge lived a grumpy troll?", "troll", ["bridge", "lived", "grumpy"], "Flip it around: a grumpy troll lived under the bridge. The troll is who lived there."),
    item("e9i", 9, "Which sentence keeps the verb tense the same?", "Yesterday we hiked up the hill and ate lunch at the top.", ["Yesterday we hike up the hill and ate lunch at the top.", "Yesterday we hiked up the hill and eat lunch at the top.", "Yesterday we hiking up the hill and ate lunch at the top."], "Both actions happened yesterday, so both verbs are past: hiked and ate."),
    item("e9j", 9, "Which word fits? This basket has ___ apples than that one.", "fewer", ["less", "lesser", "littler"], "Use fewer for things you can count, like apples."),

    item("e10a", 10, "Which sentence uses principal or principle correctly?", "The principal greeted every student.", ["The principle greeted every student.", "Honesty is my most important principal.", "The principal of gravity keeps us on the ground."], "A principal is a school leader. A principle is a rule or belief."),
    item("e10b", 10, "Which sentence uses fewer and less correctly?", "I drank less juice and ate fewer cookies.", ["I drank fewer juice and ate less cookies.", "I drank less juice and ate less cookies.", "I drank fewer juice and ate fewer cookies."], "Less is for amounts like juice. Fewer is for things you count, like cookies."),
    item("e10c", 10, "Choose the correct spelling: The hotel can ___ forty guests.", "accommodate", ["accomodate", "acommodate", "acomodate"], "Accommodate has a double c and a double m."),
    item("e10d", 10, "Which sentence uses a colon correctly?", "Bring three things: a pencil, an eraser, and a ruler.", ["Bring: three things a pencil, an eraser, and a ruler.", "Bring three: things a pencil, an eraser, and a ruler.", "Bring three things a pencil: an eraser, and a ruler."], "A colon comes after a complete idea and introduces a list."),
    item("e10e", 10, "Which verb fits? The group of students ___ waiting outside.", "is", ["are", "be", "am"], "The subject is group, which is singular. Of students just describes it."),
    item("e10f", 10, "Which sentence uses commas correctly around extra information?", "My aunt, a doctor, lives in Boston.", ["My aunt a doctor, lives in Boston.", "My aunt, a doctor lives in Boston.", "My, aunt a doctor lives in Boston."], "A doctor is extra information about my aunt, so it gets a comma on both sides."),
    item("e10g", 10, "Which word fits? Just between you and ___, this puzzle is tricky.", "me", ["I", "myself", "mine"], "After between, use me: between you and me."),
    item("e10h", 10, "What is the best revision of: Due to the fact that it was raining, we stayed in?", "Because it was raining, we stayed in.", ["Due to the fact of the rain, we stayed in inside.", "It was raining due to the fact, so we stayed in.", "Because of the fact that it was raining rain, we stayed in."], "Because says the same thing in one word. Good writing cuts extra words."),
    item("e10i", 10, "Choose the correct spelling: The school play was a huge ___.", "success", ["sucess", "succes", "sucsess"], "Success has a double c and a double s."),
    item("e10j", 10, "Which sentence uses lie and lay correctly?", "I will lie down after I lay my book on the shelf.", ["I will lay down after I lie my book on the shelf.", "I will lie down after I lie my book on the shelf.", "I will lay down after I lay my book on the shelf."], "You lie down to rest yourself. You lay an object somewhere.")
  ];

  root.Q_ENGLISH = items;
  if (typeof module !== "undefined" && module.exports) module.exports = items;
})(typeof globalThis !== "undefined" ? globalThis : this);
