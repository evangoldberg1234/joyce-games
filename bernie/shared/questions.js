/* Concrete, visual question database for Bernie (age ~4).
   - ORDER / makeRound / play keep the 6 Damstrong wheel loader parts in build order.
   - BANK holds 190 unique concrete picture/SVG questions across 10 categories
     (animals, trucks, colors, shapes, counting, objects, nature, parsha, hebrew, russian).
   - NEVER includes abstract letter-recognition or phonics-letter questions.
   - createDeck / nextQuestion persist a shuffled bag in localStorage so Bernie
     cycles through the whole pool without repeats and reshuffles cleanly without
     repeating the last question back-to-back. Answer positions are always shuffled.
   Zero external URLs, zero DOM required, zero audio. */
(function (root) {
  var DECK_STORAGE_KEY = "bernie.deck.v1";

  var ORDER = [
    { id: "rear-wheel", name: "rear wheel" },
    { id: "front-wheel", name: "front wheel" },
    { id: "engine", name: "engine" },
    { id: "cab", name: "cab" },
    { id: "arms", name: "arms" },
    { id: "bucket", name: "bucket" }
  ];

  var CATEGORIES = [
    { id: "loader", name: "Loader", icon: "🚜" },
    { id: "animals", name: "Animals", icon: "🫎" },
    { id: "trucks", name: "Trucks", icon: "🚚" },
    { id: "colors", name: "Colors", icon: "🎨" },
    { id: "shapes", name: "Shapes", icon: "⭐" },
    { id: "counting", name: "Counting", icon: "🔢" },
    { id: "objects", name: "Things", icon: "🧸" },
    { id: "nature", name: "Nature", icon: "🌳" },
    { id: "parsha", name: "Parsha", icon: "🕯️" },
    { id: "hebrew", name: "Hebrew", icon: "🇮🇱" },
    { id: "russian", name: "Russian", icon: "🧸" }
  ];

  var CATEGORY_META = {};
  (function () {
    var i;
    for (i = 0; i < CATEGORIES.length; i++) CATEGORY_META[CATEGORIES[i].id] = CATEGORIES[i];
  })();

  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }

  function svgColor(fill, rim) {
    var stroke = rim || "#3a2810";
    var inner = fill === "#ffffff" ? "#f1f5f9" : fill;
    var markup =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      '<circle cx="60" cy="60" r="46" fill="' + inner + '" stroke="' + stroke + '" stroke-width="6"/>' +
      '<ellipse cx="45" cy="40" rx="16" ry="9" fill="#ffffff" fill-opacity="0.42" transform="rotate(-24 45 40)"/>' +
      '</svg>';
    return encodeSvg(markup);
  }

  function svgShape(shapeId, fill) {
    var stroke = "#2b1d0c";
    var body = "";
    if (shapeId === "circle") {
      body = '<circle cx="60" cy="60" r="42" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6"/>';
    } else if (shapeId === "square") {
      body = '<rect x="20" y="20" width="80" height="80" rx="8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6"/>';
    } else if (shapeId === "triangle") {
      body = '<polygon points="60,16 106,98 14,98" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6" stroke-linejoin="round"/>';
    } else if (shapeId === "star") {
      body = '<polygon points="60,14 73,44 106,47 81,69 89,102 60,84 31,102 39,69 14,47 47,44" fill="' + fill + '" stroke="' + stroke + '" stroke-width="5" stroke-linejoin="round"/>';
    } else if (shapeId === "heart") {
      body = '<path d="M60 100 C20 74 14 48 28 31 C40 16 56 26 60 39 C64 26 80 16 92 31 C106 48 100 74 60 100 Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="5" stroke-linejoin="round"/>';
    } else if (shapeId === "diamond") {
      body = '<polygon points="60,14 102,60 60,106 18,60" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6" stroke-linejoin="round"/>';
    } else if (shapeId === "oval") {
      body = '<ellipse cx="60" cy="60" rx="48" ry="30" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6"/>';
    } else if (shapeId === "hexagon") {
      body = '<polygon points="36,18 84,18 106,60 84,102 36,102 14,60" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6" stroke-linejoin="round"/>';
    } else if (shapeId === "crescent") {
      body = '<path d="M76 18 A42 42 0 1 0 76 102 A32 32 0 1 1 76 18 Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="5" stroke-linejoin="round"/>';
    } else if (shapeId === "rectangle") {
      body = '<rect x="12" y="34" width="96" height="52" rx="8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6"/>';
    } else if (shapeId === "pentagon") {
      body = '<polygon points="60,15 104,47 87,99 33,99 16,47" fill="' + fill + '" stroke="' + stroke + '" stroke-width="6" stroke-linejoin="round"/>';
    } else {
      body = '<circle cx="60" cy="60" r="36" fill="none" stroke="' + fill + '" stroke-width="18"/>' +
             '<circle cx="60" cy="60" r="45" fill="none" stroke="' + stroke + '" stroke-width="3"/>' +
             '<circle cx="60" cy="60" r="27" fill="none" stroke="' + stroke + '" stroke-width="3"/>';
    }
    return encodeSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' + body + '</svg>');
  }

  function countPositions(n) {
    var layouts = {
      1: [[60, 60]],
      2: [[38, 60], [82, 60]],
      3: [[60, 34], [34, 80], [86, 80]],
      4: [[38, 38], [82, 38], [38, 82], [82, 82]],
      5: [[34, 34], [86, 34], [60, 60], [34, 86], [86, 86]],
      6: [[32, 38], [60, 38], [88, 38], [32, 80], [60, 80], [88, 80]],
      7: [[30, 32], [60, 32], [90, 32], [44, 60], [76, 60], [44, 88], [76, 88]],
      8: [[24, 38], [48, 38], [72, 38], [96, 38], [24, 80], [48, 80], [72, 80], [96, 80]],
      9: [[28, 28], [60, 28], [92, 28], [28, 60], [60, 60], [92, 60], [28, 92], [60, 92], [92, 92]],
      10: [[20, 40], [40, 40], [60, 40], [80, 40], [100, 40], [20, 80], [40, 80], [60, 80], [80, 80], [100, 80]]
    };
    return layouts[n] || layouts[1];
  }

  function svgCount(count, kind) {
    var pts = countPositions(count);
    var r = count <= 4 ? 16 : (count <= 6 ? 12 : 9.5);
    var parts = [];
    var i;
    for (i = 0; i < pts.length; i++) {
      var x = pts[i][0];
      var y = pts[i][1];
      if (kind === "star") {
        var o = r * 1.15;
        var inn = r * 0.48;
        var sp = [];
        var k;
        for (k = 0; k < 10; k++) {
          var ang = -Math.PI / 2 + (k * Math.PI) / 5;
          var rad = k % 2 === 0 ? o : inn;
          sp.push((x + Math.cos(ang) * rad).toFixed(1) + "," + (y + Math.sin(ang) * rad).toFixed(1));
        }
        parts.push('<polygon points="' + sp.join(" ") + '" fill="#facc15" stroke="#8a5a12" stroke-width="2.5"/>');
      } else if (kind === "rock") {
        parts.push('<ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * 1.1) + '" ry="' + (r * 0.85) + '" fill="#9c8a75" stroke="#4a3d2e" stroke-width="2.5"/>');
      } else if (kind === "block") {
        var s = r * 1.75;
        parts.push('<rect x="' + (x - s / 2) + '" y="' + (y - s / 2) + '" width="' + s + '" height="' + s + '" rx="4" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2.5"/>');
      } else if (kind === "heart") {
        var h = r * 0.085;
        parts.push('<path transform="translate(' + x + ',' + y + ') scale(' + h + ')" d="M0 11 C-11 3 -13 -5 -8 -10 C-4 -14 0 -9 0 -6 C0 -9 4 -14 8 -10 C13 -5 11 3 0 11 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="20"/>');
      } else if (kind === "apple") {
        parts.push('<circle cx="' + x + '" cy="' + (y + 1) + '" r="' + r + '" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5"/>' +
          '<rect x="' + (x - 1.4) + '" y="' + (y - r - 4) + '" width="2.8" height="6" rx="1" fill="#5a3a08"/>');
      } else if (kind === "gem") {
        parts.push('<polygon points="' + x + ',' + (y - r) + ' ' + (x + r) + ',' + y + ' ' + x + ',' + (y + r) + ' ' + (x - r) + ',' + y + '" fill="#10b981" stroke="#065f46" stroke-width="2.5"/>');
      } else if (kind === "berry") {
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#7c3aed" stroke="#4c1d95" stroke-width="2.5"/>');
      } else if (kind === "duck") {
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fde047" stroke="#854d0e" stroke-width="2.5"/>' +
          '<circle cx="' + (x + r * 0.35) + '" cy="' + (y - r * 0.15) + '" r="' + (r * 0.16) + '" fill="#1f2937"/>');
      } else {
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#f97316" stroke="#7c2d12" stroke-width="2.5"/>');
      }
    }
    var markup =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      '<rect x="3" y="3" width="114" height="114" rx="18" fill="#fffdf5" stroke="#e5c878" stroke-width="4"/>' +
      parts.join("") +
      '</svg>';
    return encodeSvg(markup);
  }

  function makeEmojiItems(category, rows) {
    var out = [];
    var i;
    for (i = 0; i < rows.length; i++) {
      var r = rows[i];
      out.push({
        id: category + "-" + r[0],
        category: category,
        kind: "picture",
        name: r[1],
        label: r[2] || r[1],
        emoji: r[3],
        say: r[4] || ("Find the " + r[1] + "!")
      });
    }
    return out;
  }

  var BANK = [].concat(
    makeEmojiItems("animals", [
      ["moose", "moose", "Moose", "🫎"],
      ["dog", "dog", "Dog", "🐶"],
      ["cat", "cat", "Cat", "🐱"],
      ["duck", "duck", "Duck", "🦆"],
      ["cow", "cow", "Cow", "🐮"],
      ["frog", "frog", "Frog", "🐸"],
      ["rabbit", "rabbit", "Rabbit", "🐰"],
      ["monkey", "monkey", "Monkey", "🐵"],
      ["zebra", "zebra", "Zebra", "🦓"],
      ["owl", "owl", "Owl", "🦉"],
      ["bear", "bear", "Bear", "🐻"],
      ["lion", "lion", "Lion", "🦁"],
      ["tiger", "tiger", "Tiger", "🐯"],
      ["elephant", "elephant", "Elephant", "🐘"],
      ["fox", "fox", "Fox", "🦊"],
      ["deer", "deer", "Deer", "🦌"],
      ["horse", "horse", "Horse", "🐴"],
      ["sheep", "sheep", "Sheep", "🐑"],
      ["goat", "goat", "Goat", "🐐"],
      ["turtle", "turtle", "Turtle", "🐢"],
      ["whale", "whale", "Whale", "🐳"],
      ["dolphin", "dolphin", "Dolphin", "🐬"],
      ["penguin", "penguin", "Penguin", "🐧"],
      ["squirrel", "squirrel", "Squirrel", "🐿️"],
      ["hedgehog", "hedgehog", "Hedgehog", "🦔"],
      ["kangaroo", "kangaroo", "Kangaroo", "🦘"],
      ["koala", "koala", "Koala", "🐨"],
      ["panda", "panda", "Panda", "🐼"],
      ["hippo", "hippo", "Hippo", "🦛"],
      ["rhino", "rhino", "Rhino", "🦏"],
      ["camel", "camel", "Camel", "🐪"],
      ["crocodile", "crocodile", "Crocodile", "🐊"],
      ["bat", "bat", "Bat", "🦇"],
      ["parrot", "parrot", "Parrot", "🦜"],
      ["peacock", "peacock", "Peacock", "🦚"],
      ["wolf", "wolf", "Wolf", "🐺"],
      ["llama", "llama", "Llama", "🦙"],
      ["crab", "crab", "Crab", "🦀"],
      ["octopus", "octopus", "Octopus", "🐙"],
      ["shark", "shark", "Shark", "🦈"],
      ["fish", "fish", "Fish", "🐟"],
      ["rooster", "rooster", "Rooster", "🐓"],
      ["chick", "chick", "Chick", "🐥"],
      ["flamingo", "flamingo", "Flamingo", "🦩"]
    ]),
    makeEmojiItems("trucks", [
      ["dump-truck", "dump truck", "Dump truck", "🚛"],
      ["tractor", "tractor", "Tractor", "🚜"],
      ["fire-truck", "fire truck", "Fire truck", "🚒"],
      ["police-car", "police car", "Police car", "🚓"],
      ["ambulance", "ambulance", "Ambulance", "🚑"],
      ["school-bus", "school bus", "School bus", "🚌"],
      ["delivery-truck", "delivery truck", "Delivery truck", "🚚"],
      ["pickup-truck", "pickup truck", "Pickup truck", "🛻"],
      ["taxi", "taxi", "Taxi", "🚕"],
      ["race-car", "race car", "Race car", "🏎️"],
      ["red-car", "car", "Car", "🚗"],
      ["van", "van", "Van", "🚐"],
      ["train", "train", "Train", "🚆"],
      ["steam-engine", "steam train", "Steam train", "🚂"],
      ["tram", "tram", "Tram", "🚊"],
      ["helicopter", "helicopter", "Helicopter", "🚁"],
      ["airplane", "airplane", "Airplane", "✈️"],
      ["sailboat", "sailboat", "Sailboat", "⛵"],
      ["speedboat", "speedboat", "Speedboat", "🚤"],
      ["rocket", "rocket", "Rocket", "🚀"],
      ["bicycle", "bicycle", "Bicycle", "🚲"],
      ["scooter", "scooter", "Scooter", "🛴"],
      ["motorcycle", "motorcycle", "Motorcycle", "🏍️"],
      ["crane", "construction crane", "Crane", "🏗️"],
      ["cable-car", "cable car", "Cable car", "🚡"],
      ["canoe", "canoe", "Canoe", "🛶"]
    ]),
    [
      { id: "color-red", category: "colors", kind: "color", name: "red", label: "Red", svg: svgColor("#ef4444"), say: "Find red!" },
      { id: "color-blue", category: "colors", kind: "color", name: "blue", label: "Blue", svg: svgColor("#3b82f6"), say: "Find blue!" },
      { id: "color-yellow", category: "colors", kind: "color", name: "yellow", label: "Yellow", svg: svgColor("#facc15"), say: "Find yellow!" },
      { id: "color-green", category: "colors", kind: "color", name: "green", label: "Green", svg: svgColor("#22c55e"), say: "Find green!" },
      { id: "color-orange", category: "colors", kind: "color", name: "orange", label: "Orange", svg: svgColor("#f97316"), say: "Find orange!" },
      { id: "color-purple", category: "colors", kind: "color", name: "purple", label: "Purple", svg: svgColor("#a855f7"), say: "Find purple!" },
      { id: "color-pink", category: "colors", kind: "color", name: "pink", label: "Pink", svg: svgColor("#ec4899"), say: "Find pink!" },
      { id: "color-brown", category: "colors", kind: "color", name: "brown", label: "Brown", svg: svgColor("#92400e"), say: "Find brown!" },
      { id: "color-black", category: "colors", kind: "color", name: "black", label: "Black", svg: svgColor("#1f2937", "#000000"), say: "Find black!" },
      { id: "color-white", category: "colors", kind: "color", name: "white", label: "White", svg: svgColor("#ffffff", "#64748b"), say: "Find white!" },
      { id: "color-gold", category: "colors", kind: "color", name: "gold", label: "Gold", svg: svgColor("#d4a017"), say: "Find gold!" },
      { id: "color-teal", category: "colors", kind: "color", name: "teal", label: "Teal", svg: svgColor("#14b8a6"), say: "Find teal!" }
    ],
    [
      { id: "shape-circle", category: "shapes", kind: "shape", name: "circle", label: "Circle", svg: svgShape("circle", "#3b82f6"), say: "Find the circle!" },
      { id: "shape-square", category: "shapes", kind: "shape", name: "square", label: "Square", svg: svgShape("square", "#ef4444"), say: "Find the square!" },
      { id: "shape-triangle", category: "shapes", kind: "shape", name: "triangle", label: "Triangle", svg: svgShape("triangle", "#22c55e"), say: "Find the triangle!" },
      { id: "shape-star", category: "shapes", kind: "shape", name: "star", label: "Star", svg: svgShape("star", "#facc15"), say: "Find the star!" },
      { id: "shape-heart", category: "shapes", kind: "shape", name: "heart", label: "Heart", svg: svgShape("heart", "#ec4899"), say: "Find the heart!" },
      { id: "shape-diamond", category: "shapes", kind: "shape", name: "diamond", label: "Diamond", svg: svgShape("diamond", "#a855f7"), say: "Find the diamond!" },
      { id: "shape-oval", category: "shapes", kind: "shape", name: "oval", label: "Oval", svg: svgShape("oval", "#f97316"), say: "Find the oval!" },
      { id: "shape-hexagon", category: "shapes", kind: "shape", name: "hexagon", label: "Hexagon", svg: svgShape("hexagon", "#14b8a6"), say: "Find the hexagon!" },
      { id: "shape-crescent", category: "shapes", kind: "shape", name: "crescent", label: "Crescent", svg: svgShape("crescent", "#eab308"), say: "Find the crescent!" },
      { id: "shape-rectangle", category: "shapes", kind: "shape", name: "rectangle", label: "Rectangle", svg: svgShape("rectangle", "#2563eb"), say: "Find the rectangle!" },
      { id: "shape-pentagon", category: "shapes", kind: "shape", name: "pentagon", label: "Pentagon", svg: svgShape("pentagon", "#db2777"), say: "Find the pentagon!" },
      { id: "shape-ring", category: "shapes", kind: "shape", name: "ring", label: "Ring", svg: svgShape("ring", "#d4a017"), say: "Find the ring!" }
    ],
    [
      { id: "count-1-rock", category: "counting", kind: "count", count: 1, name: "1 rock", label: "1 rock", svg: svgCount(1, "rock"), say: "Find 1 rock!" },
      { id: "count-2-ducks", category: "counting", kind: "count", count: 2, name: "2 ducks", label: "2 ducks", svg: svgCount(2, "duck"), say: "Find 2 ducks!" },
      { id: "count-3-apples", category: "counting", kind: "count", count: 3, name: "3 apples", label: "3 apples", svg: svgCount(3, "apple"), say: "Find 3 apples!" },
      { id: "count-4-stars", category: "counting", kind: "count", count: 4, name: "4 stars", label: "4 stars", svg: svgCount(4, "star"), say: "Find 4 stars!" },
      { id: "count-5-hearts", category: "counting", kind: "count", count: 5, name: "5 hearts", label: "5 hearts", svg: svgCount(5, "heart"), say: "Find 5 hearts!" },
      { id: "count-6-rocks", category: "counting", kind: "count", count: 6, name: "6 rocks", label: "6 rocks", svg: svgCount(6, "rock"), say: "Find 6 rocks!" },
      { id: "count-7-stars", category: "counting", kind: "count", count: 7, name: "7 stars", label: "7 stars", svg: svgCount(7, "star"), say: "Find 7 stars!" },
      { id: "count-8-dots", category: "counting", kind: "count", count: 8, name: "8 dots", label: "8 dots", svg: svgCount(8, "dot"), say: "Find 8 dots!" },
      { id: "count-9-blocks", category: "counting", kind: "count", count: 9, name: "9 blocks", label: "9 blocks", svg: svgCount(9, "block"), say: "Find 9 blocks!" },
      { id: "count-10-dots", category: "counting", kind: "count", count: 10, name: "10 dots", label: "10 dots", svg: svgCount(10, "dot"), say: "Find 10 dots!" },
      { id: "count-3-gems", category: "counting", kind: "count", count: 3, name: "3 gems", label: "3 gems", svg: svgCount(3, "gem"), say: "Find 3 gems!" },
      { id: "count-4-berries", category: "counting", kind: "count", count: 4, name: "4 berries", label: "4 berries", svg: svgCount(4, "berry"), say: "Find 4 berries!" }
    ],
    makeEmojiItems("objects", [
      ["apple", "apple", "Apple", "🍎"],
      ["banana", "banana", "Banana", "🍌"],
      ["strawberry", "strawberry", "Strawberry", "🍓"],
      ["grapes", "grapes", "Grapes", "🍇"],
      ["watermelon", "watermelon", "Watermelon", "🍉"],
      ["carrot", "carrot", "Carrot", "🥕"],
      ["broccoli", "broccoli", "Broccoli", "🥦"],
      ["corn", "corn", "Corn", "🌽"],
      ["pizza", "pizza", "Pizza", "🍕"],
      ["cookie", "cookie", "Cookie", "🍪"],
      ["cupcake", "cupcake", "Cupcake", "🧁"],
      ["bread", "bread", "Bread", "🍞"],
      ["egg", "egg", "Egg", "🥚"],
      ["cheese", "cheese", "Cheese", "🧀"],
      ["ice-cream", "ice cream", "Ice cream", "🍦"],
      ["ball", "ball", "Ball", "⚽"],
      ["kite", "kite", "Kite", "🪁"],
      ["balloon", "balloon", "Balloon", "🎈"],
      ["drum", "drum", "Drum", "🥁"],
      ["guitar", "guitar", "Guitar", "🎸"],
      ["teddy-bear", "teddy bear", "Teddy bear", "🧸"],
      ["robot", "robot", "Robot", "🤖"],
      ["puzzle", "puzzle piece", "Puzzle piece", "🧩"],
      ["umbrella", "umbrella", "Umbrella", "☂️"],
      ["boot", "boot", "Boot", "👢"],
      ["hat", "hat", "Hat", "🎩"],
      ["mitten", "mitten", "Mitten", "🧤"],
      ["toothbrush", "toothbrush", "Toothbrush", "🪥"],
      ["soap", "soap", "Soap", "🧼"],
      ["bell", "bell", "Bell", "🔔"],
      ["clock", "clock", "Clock", "⏰"],
      ["house", "house", "House", "🏠"]
    ]),
    makeEmojiItems("nature", [
      ["tree", "tree", "Tree", "🌳"],
      ["flower", "flower", "Flower", "🌸"],
      ["leaf", "leaf", "Leaf", "🍃"],
      ["sun", "sun", "Sun", "☀️"],
      ["cloud", "cloud", "Cloud", "☁️"],
      ["rainbow", "rainbow", "Rainbow", "🌈"],
      ["snowflake", "snowflake", "Snowflake", "❄️"],
      ["mountain", "mountain", "Mountain", "⛰️"],
      ["campfire", "campfire", "Campfire", "🔥"],
      ["cactus", "cactus", "Cactus", "🌵"],
      ["mushroom", "mushroom", "Mushroom", "🍄"],
      ["acorn", "acorn", "Acorn", "🌰"],
      ["feather", "feather", "Feather", "🪶"],
      ["seashell", "seashell", "Seashell", "🐚"],
      ["bright-star", "bright star", "Bright star", "🌟"],
      ["sunflower", "sunflower", "Sunflower", "🌻"],
      ["tulip", "tulip", "Tulip", "🌷"],
      ["palm-tree", "palm tree", "Palm tree", "🌴"]
    ]),
    makeEmojiItems("parsha", [
      ["shofar", "shofar", "Shofar", "📯"],
      ["challah", "challah", "Challah", "🥖"],
      ["menorah", "menorah", "Menorah", "🕎"],
      ["candle", "Shabbat candle", "Candle", "🕯️"],
      ["scroll", "Torah scroll", "Torah scroll", "📜"],
      ["crown", "crown", "Crown", "👑"],
      ["dove", "dove", "Dove", "🕊️"],
      ["honey", "honey", "Honey", "🍯"],
      ["tent", "tent", "Tent", "⛺"],
      ["basket", "basket", "Basket", "🧺"],
      ["palm", "lulav branch", "Lulav branch", "🌿"],
      ["harp", "harp", "Harp", "🪉"],
      ["matzah", "flatbread", "Matzah", "🫓"],
      ["cup", "kiddush cup", "Kiddush cup", "🏆"]
    ]),
    makeEmojiItems("hebrew", [
      ["kelev", "kelev", "Kelev (dog)", "🐶", "Find the kelev!"],
      ["chatul", "chatul", "Chatul (cat)", "🐱", "Find the chatul!"],
      ["dag", "dag", "Dag (fish)", "🐟", "Find the dag!"],
      ["tapuach", "tapuach", "Tapuach (apple)", "🍎", "Find the tapuach!"],
      ["shemesh", "shemesh", "Shemesh (sun)", "☀️", "Find the shemesh!"],
      ["etz", "etz", "Etz (tree)", "🌳", "Find the etz!"],
      ["perach", "perach", "Perach (flower)", "🌸", "Find the perach!"],
      ["otobus", "otobus", "Otobus (bus)", "🚌", "Find the otobus!"],
      ["sefer", "sefer", "Sefer (book)", "📘", "Find the sefer!"],
      ["mayim", "mayim", "Mayim (water)", "💧", "Find the mayim!"]
    ]),
    makeEmojiItems("russian", [
      ["sobaka", "sobaka", "Sobaka (dog)", "🐶", "Find the sobaka!"],
      ["koshka", "koshka", "Koshka (cat)", "🐱", "Find the koshka!"],
      ["ryba", "ryba", "Ryba (fish)", "🐟", "Find the ryba!"],
      ["yabloko", "yabloko", "Yabloko (apple)", "🍎", "Find the yabloko!"],
      ["solntse", "solntse", "Solntse (sun)", "☀️", "Find the solntse!"],
      ["dom", "dom", "Dom (house)", "🏠", "Find the dom!"],
      ["mashina", "mashina", "Mashina (car)", "🚗", "Find the mashina!"],
      ["myach", "myach", "Myach (ball)", "⚽", "Find the myach!"],
      ["derevo", "derevo", "Derevo (tree)", "🌳", "Find the derevo!"],
      ["tsvetok", "tsvetok", "Tsvetok (flower)", "🌻", "Find the tsvetok!"]
    ])
  );

  var BANK_BY_ID = {};
  (function () {
    var i;
    for (i = 0; i < BANK.length; i++) BANK_BY_ID[BANK[i].id] = BANK[i];
  })();

  function shuffle(rng, list) {
    var arr = list.slice();
    var i;
    for (i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function pair(rng, pool, salt) {
    var shift = (Math.floor(rng() * pool.length) + salt) % pool.length;
    var first = pool[shift];
    var hop = 1 + Math.floor(rng() * (pool.length - 1));
    var second = pool[(shift + hop) % pool.length];
    if (second === first) second = pool[(shift + 1) % pool.length];
    return [first, second];
  }

  var WHEEL_MATE = { "rear-wheel": "front-wheel", "front-wheel": "rear-wheel" };

  /* Distractors come from the whole loader. Parts already on the machine
     are used only when two fresh ones are not left. A wheel question
     never offers the other wheel, so it is not a coin flip. */
  function poolFor(index) {
    var answer = ORDER[index];
    var mate = WHEEL_MATE[answer.id];
    var fresh = [];
    var older = [];
    var i;
    for (i = 0; i < ORDER.length; i++) {
      if (ORDER[i].id === answer.id) continue;
      if (mate && ORDER[i].id === mate) continue;
      if (i > index) fresh.push(ORDER[i]);
      else older.push(ORDER[i]);
    }
    if (fresh.length >= 2) return fresh;
    return fresh.concat(older);
  }

  function makeRound(rng, index, previousKey) {
    var random = rng || Math.random;
    var answer = ORDER[index];
    var pool = poolFor(index);
    var tries = 0;
    var round;
    do {
      var picked = pair(random, pool, tries);
      var choices = shuffle(random, [answer, picked[0], picked[1]]);
      var ids = [answer.id, picked[0].id, picked[1].id].slice().sort();
      round = {
        index: index,
        id: answer.id,
        category: "loader",
        categoryName: "Loader",
        kind: "loader",
        name: answer.name,
        label: answer.name.charAt(0).toUpperCase() + answer.name.slice(1),
        say: "Find the " + answer.name + "!",
        answer: answer.id,
        choices: choices.map(function (part) {
          return { id: part.id, name: part.name };
        }),
        key: ids.join("+")
      };
      tries += 1;
    } while (round.key === previousKey && tries < 8);
    return round;
  }

  function play(rng) {
    var random = rng || Math.random;
    var rounds = [];
    var prev = "";
    var i;
    for (i = 0; i < ORDER.length; i++) {
      var round = makeRound(random, i, prev);
      rounds.push(round);
      prev = round.key;
    }
    return rounds;
  }

  function distractorPool(item) {
    var same = [];
    var i;
    for (i = 0; i < BANK.length; i++) {
      var candidate = BANK[i];
      if (candidate.id === item.id) continue;
      if (candidate.category !== item.category) continue;
      if (item.kind === "count" && candidate.count === item.count) continue;
      if (item.emoji && candidate.emoji && candidate.emoji === item.emoji) continue;
      same.push(candidate);
    }
    if (same.length >= 2) return same;
    var fallback = [];
    for (i = 0; i < BANK.length; i++) {
      if (BANK[i].id !== item.id && BANK[i].emoji !== item.emoji) fallback.push(BANK[i]);
    }
    return fallback;
  }

  function formatChoice(item) {
    var out = {
      id: item.id,
      name: item.name,
      label: item.label || item.name
    };
    if (item.emoji) out.emoji = item.emoji;
    if (item.svg) out.svg = item.svg;
    if (typeof item.count === "number") out.count = item.count;
    return out;
  }

  function pickDistractors(rng, item, pool, salt) {
    var picked = pair(rng, pool, salt);
    var first = picked[0];
    var second = picked[1];
    function clashes(a, b) {
      if (a.id === b.id) return true;
      if (item.kind === "count" && a.count === b.count) return true;
      if (a.emoji && b.emoji && a.emoji === b.emoji) return true;
      return false;
    }
    if (clashes(first, second)) {
      var i;
      for (i = 0; i < pool.length; i++) {
        var cand = pool[i];
        if (!clashes(first, cand) && !clashes(item, cand)) {
          second = cand;
          break;
        }
      }
    }
    return [first, second];
  }

  function makeBankRound(rng, item, opts) {
    var random = rng || Math.random;
    var options = opts || {};
    var pool = distractorPool(item);
    var prevKey = options.previousKey || "";
    var tries = 0;
    var round;
    do {
      var picked = pickDistractors(random, item, pool, tries);
      var choices = shuffle(random, [item, picked[0], picked[1]]);
      var ids = [item.id, picked[0].id, picked[1].id].slice().sort();
      var meta = CATEGORY_META[item.category] || { name: item.category, icon: "" };
      round = {
        index: typeof options.index === "number" ? options.index : -1,
        id: item.id,
        category: item.category,
        categoryName: meta.name,
        categoryIcon: meta.icon,
        kind: item.kind,
        name: item.name,
        label: item.label || item.name,
        emoji: item.emoji || "",
        svg: item.svg || "",
        say: item.say,
        answer: item.id,
        choices: choices.map(formatChoice),
        key: ids.join("+")
      };
      tries += 1;
    } while (round.key === prevKey && tries < 8);
    return round;
  }

  function safeStorage(candidate) {
    if (candidate && typeof candidate.getItem === "function" && typeof candidate.setItem === "function") {
      return candidate;
    }
    try {
      if (root && root.localStorage &&
          typeof root.localStorage.getItem === "function" &&
          typeof root.localStorage.setItem === "function") {
        return root.localStorage;
      }
    } catch (err) { /* storage disabled */ }
    return null;
  }

  function itemsForCategory(category) {
    if (!category || category === "all") return BANK.slice();
    var out = [];
    var i;
    for (i = 0; i < BANK.length; i++) {
      if (BANK[i].category === category) out.push(BANK[i]);
    }
    return out.length ? out : BANK.slice();
  }

  function readAllDecks(storage, storageKey) {
    if (!storage) return {};
    try {
      var raw = storage.getItem(storageKey);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function writeAllDecks(storage, storageKey, map) {
    if (!storage) return;
    try {
      storage.setItem(storageKey, JSON.stringify(map));
    } catch (err) { /* quota or privacy mode */ }
  }

  function validBag(entry, validIds) {
    if (!entry || !Array.isArray(entry.order) || entry.order.length !== validIds.length) return false;
    var seen = {};
    var i;
    for (i = 0; i < entry.order.length; i++) {
      var id = entry.order[i];
      if (!validIdsMap(validIds, id) || seen[id]) return false;
      seen[id] = true;
    }
    return typeof entry.cursor === "number" && entry.cursor >= 0 && entry.cursor <= entry.order.length;
  }

  function validIdsMap(validIds, id) {
    return validIds.indexOf(id) !== -1;
  }

  function createDeck(opts) {
    var options = opts || {};
    var category = options.category || "all";
    var items = Array.isArray(options.items) && options.items.length
      ? options.items.slice()
      : itemsForCategory(category);
    var ids = items.map(function (it) { return it.id; });
    var byId = {};
    var i;
    for (i = 0; i < items.length; i++) byId[items[i].id] = items[i];
    var storage = safeStorage(options.storage);
    var storageKey = options.storageKey || DECK_STORAGE_KEY;
    var deckId = String(category);
    var rng = options.rng || Math.random;

    function loadEntry() {
      var all = readAllDecks(storage, storageKey);
      var entry = all[deckId];
      if (validBag(entry, ids)) {
        return {
          order: entry.order.slice(),
          cursor: entry.cursor,
          lastId: typeof entry.lastId === "string" ? entry.lastId : "",
          lastKey: typeof entry.lastKey === "string" ? entry.lastKey : ""
        };
      }
      return { order: [], cursor: 0, lastId: "", lastKey: "" };
    }

    function saveEntry(entry) {
      var all = readAllDecks(storage, storageKey);
      all[deckId] = {
        order: entry.order.slice(),
        cursor: entry.cursor,
        lastId: entry.lastId,
        lastKey: entry.lastKey
      };
      writeAllDecks(storage, storageKey, all);
    }

    function reshuffle(entry, random) {
      var fresh = shuffle(random, ids);
      if (fresh.length > 1 && entry.lastId && fresh[0] === entry.lastId) {
        var swapAt = 1 + Math.floor(random() * (fresh.length - 1));
        var tmp = fresh[0];
        fresh[0] = fresh[swapAt];
        fresh[swapAt] = tmp;
      }
      entry.order = fresh;
      entry.cursor = 0;
    }

    var state = loadEntry();

    function draw(drawOpts) {
      var dOpts = drawOpts || {};
      var random = dOpts.rng || rng;
      if (!state.order.length || state.cursor >= state.order.length) {
        reshuffle(state, random);
      }
      var nextId = state.order[state.cursor];
      if (state.order.length > 1 && nextId === state.lastId) {
        reshuffle(state, random);
        nextId = state.order[state.cursor];
      }
      state.cursor += 1;
      var item = byId[nextId];
      if (options.items) {
        state.lastId = nextId;
        state.lastKey = nextId;
        saveEntry(state);
        return item;
      }
      var round = makeBankRound(random, item, {
        index: typeof dOpts.index === "number" ? dOpts.index : -1,
        previousKey: dOpts.previousKey || state.lastKey
      });
      state.lastId = nextId;
      state.lastKey = round.key;
      saveEntry(state);
      return round;
    }

    function remaining() {
      if (!state.order.length) return ids.length;
      return Math.max(0, state.order.length - state.cursor);
    }

    function reset() {
      state = { order: [], cursor: 0, lastId: "", lastKey: "" };
      saveEntry(state);
    }

    function getState() {
      return {
        category: deckId,
        size: ids.length,
        cursor: state.cursor,
        remaining: remaining(),
        lastId: state.lastId,
        order: state.order.slice()
      };
    }

    return {
      category: deckId,
      size: ids.length,
      draw: draw,
      remaining: remaining,
      reset: reset,
      getState: getState
    };
  }

  function nextQuestion(opts) {
    var deck = createDeck(opts);
    return deck.draw(opts);
  }

  function resetDeck(category, storage) {
    var deck = createDeck({ category: category || "all", storage: storage });
    deck.reset();
  }

  var EXCAVATOR_ORDER = [
    { id: "tracks", name: "tracks" },
    { id: "cab", name: "cab" },
    { id: "counterweight", name: "counterweight" },
    { id: "boom", name: "boom" },
    { id: "stick", name: "stick" },
    { id: "bucket", name: "bucket" }
  ];

  var ENGINE_ORDER = [
    { id: "block", name: "engine block" },
    { id: "pistons", name: "pistons" },
    { id: "head", name: "cylinder head" },
    { id: "intake", name: "air filter" },
    { id: "turbo", name: "turbocharger" },
    { id: "alternator", name: "alternator" },
    { id: "exhaust", name: "exhaust" }
  ];

  function makeVehicleRound(rng, order, index, previousKey, category, categoryName) {
    var random = rng || Math.random;
    var answer = order[index];
    var pool = [];
    var i;
    for (i = 0; i < order.length; i++) {
      if (order[i].id !== answer.id) pool.push(order[i]);
    }
    var tries = 0;
    var round;
    do {
      var picked = pair(random, pool, tries);
      var choices = shuffle(random, [answer, picked[0], picked[1]]);
      var ids = [answer.id, picked[0].id, picked[1].id].slice().sort();
      round = {
        index: index,
        id: answer.id,
        category: category,
        categoryName: categoryName,
        kind: category,
        name: answer.name,
        label: answer.name.charAt(0).toUpperCase() + answer.name.slice(1),
        say: "Find the " + answer.name + "!",
        answer: answer.id,
        choices: choices.map(function (part) {
          var choice = { id: part.id, name: part.name };
          if (part.svg) choice.svg = part.svg;
          return choice;
        }),
        key: ids.join("+")
      };
      tries += 1;
    } while (round.key === previousKey && tries < 8);
    return round;
  }

  function vehicleQuestions(order, category, categoryName) {
    return {
      order: order,
      makeRound: function (rng, index, previousKey) {
        return makeVehicleRound(rng, order, index, previousKey, category, categoryName);
      },
      createDeck: createDeck
    };
  }

  var api = {
    DECK_STORAGE_KEY: DECK_STORAGE_KEY,
    order: ORDER,
    excavatorOrder: EXCAVATOR_ORDER,
    engineOrder: ENGINE_ORDER,
    bank: BANK,
    categories: CATEGORIES,
    totalCount: ORDER.length + BANK.length,
    makeRound: makeRound,
    makeVehicleRound: makeVehicleRound,
    makeBankRound: makeBankRound,
    vehicleQuestions: vehicleQuestions,
    play: play,
    createDeck: createDeck,
    nextQuestion: nextQuestion,
    resetDeck: resetDeck,
    svgColor: svgColor,
    svgShape: svgShape,
    svgCount: svgCount
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieQuestions = api;
})(typeof window !== "undefined" ? window : global);
