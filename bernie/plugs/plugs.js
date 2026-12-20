(function () {
  var stage = document.getElementById("stage");
  if (!stage || !window.BernieFind || !window.BerniePlugs) return;
  BernieFind.start({
    mount: stage,
    items: window.BerniePlugs.items,
    category: "plugs",
    storageKey: "bernie.deck.plugs.v1",
    letters: false,
    showTarget: true,
    choiceCount: 4,
    speak: window.BernieSpeak,
    questions: window.BernieQuestions,
    targetSvg: function (item) { return item.portSvg; },
    choiceSvg: function (item) { return item.svg; }
  });
})();
