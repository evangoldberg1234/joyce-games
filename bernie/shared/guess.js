/* A wrong tap locks this round so Bernie never redoes a missed question:
   show brief wrong feedback and advance to a fresh question.
   A second tap on a finished round does nothing. */
(function (root) {
  function createState() {
    return { round: openRound() };
  }

  function openRound() {
    return { done: false };
  }

  function nextQuestion(state) {
    state.round = openRound();
  }

  function answer(state, correct) {
    var round = state.round;
    if (round.done) {
      return {
        ignore: true,
        earned: false,
        cooldown: false,
        greyChoice: false,
        wrong: false,
        advance: false,
        say: "",
        revoke: false
      };
    }
    round.done = true;
    if (!correct) {
      return {
        ignore: false,
        earned: false,
        cooldown: false,
        greyChoice: true,
        wrong: true,
        advance: true,
        say: "Try again",
        revoke: false
      };
    }
    return {
      ignore: false,
      earned: true,
      cooldown: false,
      greyChoice: false,
      wrong: false,
      advance: true,
      say: "Yes!",
      revoke: false
    };
  }

  var api = {
    createState: createState,
    nextQuestion: nextQuestion,
    answer: answer
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieGuess = api;
})(typeof window !== "undefined" ? window : global);
