(function () {
  var stage = document.getElementById("stage");
  if (!stage || !window.BernieBuild || !window.BernieQuestions || !window.BernieExcavatorParts) return;

  var parts = window.BernieExcavatorParts.parts;
  var order = parts.map(function (part) {
    return { id: part.id, name: part.name.toLowerCase(), svg: part.svg };
  });
  var questions = window.BernieQuestions.vehicleQuestions(order, "excavator", "Excavator");

  var vehicle = {
    id: "excavator",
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
        window.BernieExcavatorPlay.start({
          mount: stage,
          speak: window.BernieSpeak,
          onAgain: play
        });
      }
    });
  }

  play();
})();
