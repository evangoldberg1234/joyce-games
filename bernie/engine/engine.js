(function () {
  var stage = document.getElementById("stage");
  if (!stage || !window.BernieBuild || !window.BernieQuestions || !window.BernieEngineParts) return;

  var parts = window.BernieEngineParts.parts;
  var order = parts.map(function (part) {
    return { id: part.id, name: part.name.toLowerCase(), svg: part.svg };
  });
  var questions = window.BernieQuestions.vehicleQuestions(order, "engine", "Engine");

  var vehicle = {
    id: "engine",
    parts: parts,
    draw: function () {}
  };

  function play() {
    BernieBuild.start({
      mount: stage,
      vehicle: vehicle,
      questions: questions,
      speak: window.BernieSpeak,
      onDone: function () {
        window.BernieEnginePlay.start({
          mount: stage,
          speak: window.BernieSpeak,
          onAgain: play
        });
      }
    });
  }

  play();
})();
