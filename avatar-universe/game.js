/* Avatar Universe shell. Four modes, one page. */
(function () {
  var tabs = [
    { id: "people", label: "People" },
    { id: "houses", label: "Houses" },
    { id: "planets", label: "Planets" },
    { id: "games", label: "Games" }
  ];

  function show(id) {
    var i;
    for (i = 0; i < tabs.length; i++) {
      var on = tabs[i].id === id;
      var panel = document.getElementById("panel-" + tabs[i].id);
      var tab = document.getElementById("tab-" + tabs[i].id);
      panel.hidden = !on;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    }
    if (id === "games" && window.AUGames && AUGames.resume) AUGames.resume();
    else if (window.AUGames && AUGames.pause) AUGames.pause();
    if (window.AUUI) AUUI.fit();
  }

  AUPeople.mount(document.getElementById("panel-people"));
  AUHouses.mount(document.getElementById("panel-houses"));
  AUPlanets.mount(document.getElementById("panel-planets"));
  AUGames.mount(document.getElementById("panel-games"));
  if (window.AUProfiles) AUProfiles.mount();
  if (window.AUPhone) AUPhone.mount();
  if (window.AULeader) AULeader.mount();

  var n;
  for (n = 0; n < tabs.length; n++) {
    (function (id) {
      document.getElementById("tab-" + id).addEventListener("click", function () { show(id); });
    })(tabs[n].id);
  }
  show("people");
})();
