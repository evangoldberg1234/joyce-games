/* Saved people, houses, planets, and mini-games. localStorage key joyce-avatar-universe. */
(function (root) {
  var KEY = "joyce-avatar-universe";
  var listeners = [];
  var memory = null;

  function catalog() {
    if (root.AUCatalog) return root.AUCatalog;
    if (typeof require === "function") return require("./catalog.js");
    return null;
  }

  function seed() {
    return {
      avatars: [
        {
          id: "seed-luna",
          name: "Luna Star",
          skin: "peach",
          hair: "long",
          hairColor: "violet",
          eyes: "starry",
          outfit: "cape",
          outfitColor: "gold",
          hat: "crown",
          pet: "star"
        },
        {
          id: "seed-pip",
          name: "Pip Pilot",
          skin: "amber",
          hair: "short",
          hairColor: "aqua",
          eyes: "cool",
          outfit: "spacesuit",
          outfitColor: "aqua",
          hat: "antenna",
          pet: "dragon"
        },
        {
          id: "seed-rosie",
          name: "Rosie Moss",
          skin: "rose",
          hair: "puffs",
          hairColor: "pink",
          eyes: "happy",
          outfit: "dress",
          outfitColor: "pink",
          hat: "flower",
          pet: "bunny"
        }
      ],
      houses: [
        {
          id: "seed-cottage",
          name: "Star Cottage",
          style: "cottage",
          wall: "blush",
          trim: "grape",
          items: [
            { kind: "window", c: 0, r: 0 },
            { kind: "shelf", c: 1, r: 0 },
            { kind: "art", c: 3, r: 0 },
            { kind: "bed", c: 0, r: 1 },
            { kind: "table", c: 2, r: 1 },
            { kind: "lamp", c: 3, r: 1 },
            { kind: "rug", c: 1, r: 2 },
            { kind: "plant", c: 3, r: 2 }
          ],
          guests: ["seed-luna"]
        },
        {
          id: "seed-cloud",
          name: "Cloud Club",
          style: "cloud",
          wall: "sky",
          trim: "ocean",
          items: [
            { kind: "window", c: 1, r: 0 },
            { kind: "art", c: 2, r: 0 },
            { kind: "couch", c: 0, r: 1 },
            { kind: "flowers", c: 3, r: 1 },
            { kind: "lamp", c: 0, r: 2 },
            { kind: "petbed", c: 2, r: 2 },
            { kind: "chair", c: 3, r: 2 }
          ],
          guests: ["seed-rosie", "seed-pip"]
        }
      ],
      planets: [
        {
          id: "seed-gumdrop",
          name: "Gumdrop",
          biome: "candy",
          rings: true,
          moons: 2,
          glow: true,
          stars: true,
          houses: [{ id: "seed-cottage", t: 0.28 }],
          people: [
            { id: "seed-luna", t: 0.52 },
            { id: "seed-rosie", t: 0.78 }
          ]
        },
        {
          id: "seed-crystal",
          name: "Crystal Bay",
          biome: "crystal",
          rings: false,
          moons: 1,
          glow: true,
          stars: true,
          houses: [{ id: "seed-cloud", t: 0.66 }],
          people: [{ id: "seed-pip", t: 0.32 }]
        }
      ],
      games: [
        {
          id: "seed-starrun",
          name: "Luna's Star Run",
          avatarId: "seed-luna",
          planetId: "seed-gumdrop",
          template: "star",
          treat: "star",
          hazard: "comet",
          speed: "medium",
          target: 8
        },
        {
          id: "seed-skycandy",
          name: "Sky Candies",
          avatarId: "seed-rosie",
          planetId: "seed-gumdrop",
          template: "sky",
          treat: "candy",
          hazard: "storm",
          speed: "slow",
          target: 8
        },
        {
          id: "seed-maze",
          name: "Moss Maze",
          avatarId: "seed-pip",
          planetId: "seed-crystal",
          template: "maze",
          treat: "gem",
          hazard: "spike",
          speed: "medium",
          target: 5
        }
      ]
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function normalize(raw) {
    var data = raw && typeof raw === "object" ? raw : {};
    return {
      avatars: asArray(data.avatars),
      houses: asArray(data.houses),
      planets: asArray(data.planets),
      games: asArray(data.games)
    };
  }

  function read() {
    try {
      if (typeof localStorage === "undefined") return null;
      return localStorage.getItem(KEY);
    } catch (err) {
      return null;
    }
  }

  function write(data) {
    memory = data;
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (err) { /* keep the in-memory copy */ }
  }

  function load() {
    if (memory) return memory;
    var raw = read();
    if (!raw) {
      memory = seed();
      write(memory);
      return memory;
    }
    try {
      memory = normalize(JSON.parse(raw));
    } catch (err) {
      memory = seed();
      write(memory);
    }
    return memory;
  }

  function emit() {
    var i;
    for (i = 0; i < listeners.length; i++) listeners[i](memory);
  }

  function persist() {
    write(memory);
    emit();
  }

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 46656).toString(36);
  }

  function upsert(list, item) {
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === item.id) {
        list[i] = item;
        return item;
      }
    }
    list.push(item);
    return item;
  }

  function dropId(list, id) {
    var next = [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id !== id) next.push(list[i]);
    }
    return next;
  }

  function saveAvatar(avatar) {
    var item = clone(avatar);
    delete item.lock;
    if (!item.id) item.id = uid("ava");
    if (!item.name) item.name = "Pal " + (memory.avatars.length + 1);
    var existing = find(memory.avatars, item.id);
    if (existing && existing.lock) item.lock = clone(existing.lock);
    upsert(memory.avatars, item);
    persist();
    return item;
  }

  function setAvatarLock(id, lock) {
    var item = find(memory.avatars, id);
    if (!item) return null;
    if (lock) item.lock = clone(lock);
    else delete item.lock;
    persist();
    return item;
  }

  function removeAvatar(id) {
    memory.avatars = dropId(memory.avatars, id);
    var i;
    var j;
    for (i = 0; i < memory.houses.length; i++) {
      var guests = [];
      var list = memory.houses[i].guests || [];
      for (j = 0; j < list.length; j++) if (list[j] !== id) guests.push(list[j]);
      memory.houses[i].guests = guests;
    }
    for (i = 0; i < memory.planets.length; i++) {
      var people = memory.planets[i].people || [];
      var kept = [];
      for (j = 0; j < people.length; j++) if (people[j].id !== id) kept.push(people[j]);
      memory.planets[i].people = kept;
    }
    persist();
  }

  function saveHouse(house) {
    var item = clone(house);
    if (!item.id) item.id = uid("house");
    if (!item.name) item.name = "House " + (memory.houses.length + 1);
    item.items = asArray(item.items);
    item.guests = asArray(item.guests);
    upsert(memory.houses, item);
    persist();
    return item;
  }

  function removeHouse(id) {
    memory.houses = dropId(memory.houses, id);
    var i;
    var j;
    for (i = 0; i < memory.planets.length; i++) {
      var houses = memory.planets[i].houses || [];
      var kept = [];
      for (j = 0; j < houses.length; j++) if (houses[j].id !== id) kept.push(houses[j]);
      memory.planets[i].houses = kept;
    }
    persist();
  }

  function savePlanet(planet) {
    var item = clone(planet);
    if (!item.id) item.id = uid("planet");
    if (!item.name) item.name = "Planet " + (memory.planets.length + 1);
    item.houses = asArray(item.houses);
    item.people = asArray(item.people);
    item.moons = Math.max(0, Math.min(3, Number(item.moons) || 0));
    upsert(memory.planets, item);
    persist();
    return item;
  }

  function removePlanet(id) {
    memory.planets = dropId(memory.planets, id);
    persist();
  }

  function saveGame(game) {
    var item = clone(game);
    if (!item.id) item.id = uid("game");
    if (!item.name) item.name = "Game " + (memory.games.length + 1);
    var target = Number(item.target) || 8;
    if (target < 1) target = 1;
    if (target > 30) target = 30;
    item.target = target;
    upsert(memory.games, item);
    persist();
    return item;
  }

  function removeGame(id) {
    memory.games = dropId(memory.games, id);
    persist();
  }

  function find(list, id) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  load();

  var api = {
    KEY: KEY,
    seed: seed,
    clone: clone,
    data: function () { return memory; },
    subscribe: function (fn) { listeners.push(fn); },
    saveAvatar: saveAvatar,
    setAvatarLock: setAvatarLock,
    removeAvatar: removeAvatar,
    saveHouse: saveHouse,
    removeHouse: removeHouse,
    savePlanet: savePlanet,
    removePlanet: removePlanet,
    saveGame: saveGame,
    removeGame: removeGame,
    avatar: function (id) { return find(memory.avatars, id); },
    house: function (id) { return find(memory.houses, id); },
    planet: function (id) { return find(memory.planets, id); },
    game: function (id) { return find(memory.games, id); },
    knownIds: function () {
      var cat = catalog();
      return cat;
    }
  };

  root.AUStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
