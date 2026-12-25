/* Pure stage evolution logic for Bernie's Loader to Excavator game.
   Runs identically in browser and Node.js tests. Zero DOM or audio dependencies. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BernieGrowStages = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STAGES = [
    {
      index: 0,
      id: "skid",
      name: "Skid-Steer",
      minDumps: 0,
      scale: 0.82,
      kind: "loader",
      wheels: 2,
      bucketCapacity: 1,
      bodyColor: "#ffd43b",
      accentColor: "#f08c00",
      stripeColor: "#1d4ed8",
      beacons: 0,
      exhaustStacks: 1
    },
    {
      index: 1,
      id: "wheel",
      name: "Wheel Loader",
      minDumps: 3,
      scale: 1.0,
      kind: "loader",
      wheels: 2,
      bucketCapacity: 1.3,
      bodyColor: "#fcc419",
      accentColor: "#d97706",
      stripeColor: "#1e40af",
      beacons: 0,
      exhaustStacks: 1
    },
    {
      index: 2,
      id: "quarry",
      name: "Quarry Loader",
      minDumps: 6,
      scale: 1.18,
      kind: "loader",
      wheels: 2,
      bucketCapacity: 1.6,
      bodyColor: "#f59f00",
      accentColor: "#b45309",
      stripeColor: "#dc2626",
      beacons: 1,
      exhaustStacks: 2
    },
    {
      index: 3,
      id: "excavator",
      name: "Excavator",
      minDumps: 9,
      scale: 1.12,
      kind: "excavator",
      wheels: 0,
      bucketCapacity: 2,
      bodyColor: "#f5b014",
      accentColor: "#a16207",
      stripeColor: "#1d4ed8",
      beacons: 1,
      exhaustStacks: 1
    },
    {
      index: 4,
      id: "mega",
      name: "Mega-Excavator",
      minDumps: 12,
      scale: 1.34,
      kind: "excavator",
      wheels: 0,
      bucketCapacity: 3,
      bodyColor: "#ffbe0b",
      accentColor: "#92400e",
      stripeColor: "#e11d48",
      beacons: 2,
      exhaustStacks: 2
    }
  ];

  var WIN_DUMPS = STAGES[STAGES.length - 1].minDumps;

  function stageForDumps(dumps) {
    var d = Math.max(0, Math.floor(Number(dumps) || 0));
    var chosen = STAGES[0];
    for (var i = 0; i < STAGES.length; i++) {
      if (d >= STAGES[i].minDumps) chosen = STAGES[i];
    }
    return chosen;
  }

  function nextStage(stageIndex) {
    var next = stageIndex + 1;
    if (next >= STAGES.length) return null;
    return STAGES[next];
  }

  function meterFraction(dumps) {
    var d = Math.max(0, Number(dumps) || 0);
    return Math.min(1, d / WIN_DUMPS);
  }

  function recordDump(state) {
    var prevStage = stageForDumps(state.dumps);
    state.dumps = (state.dumps || 0) + 1;
    var curStage = stageForDumps(state.dumps);
    var evolved = curStage.index > prevStage.index;
    var won = curStage.index === STAGES.length - 1 && prevStage.index < STAGES.length - 1;
    state.stage = curStage;
    return {
      dumps: state.dumps,
      prevStage: prevStage,
      stage: curStage,
      evolved: evolved,
      won: won
    };
  }

  return {
    STAGES: STAGES,
    WIN_DUMPS: WIN_DUMPS,
    stageForDumps: stageForDumps,
    nextStage: nextStage,
    meterFraction: meterFraction,
    recordDump: recordDump
  };
});
