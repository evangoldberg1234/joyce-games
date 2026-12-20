(function () {
  var stage = document.getElementById("stage");
  if (!stage || !window.BernieFind || !window.BernieCarAbc) return;
  BernieFind.start({
    mount: stage,
    items: window.BernieCarAbc.items,
    category: "car-abc",
    storageKey: "bernie.deck.car-abc.v1",
    letters: true,
    showTarget: true,
    choiceCount: 4,
    speak: window.BernieSpeak,
    questions: window.BernieQuestions
  });
})();
