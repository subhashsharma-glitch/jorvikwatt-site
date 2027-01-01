/* Jorvik Watt home-page festive banner.
   Inclusive Europe/London dates. Preview with ?date=YYYY-MM-DD or ?festive=<id>.
   Only add dates checked against a reliable source. */
(function () {
  "use strict";
  var festivals = [
    { id: "diwali", festival: "diwali", start: "2026-11-06", end: "2026-11-08", greeting: "Happy Diwali", line: "Wishing everyone a bright Festival of Lights.", icon: "diya" },
    { id: "christmas", festival: "christmas", start: "2026-12-21", end: "2026-12-26", greeting: "Merry Christmas", line: "Wishing you and your family a warm and peaceful Christmas.", icon: "star" },
    { id: "new-year", festival: "new-year", start: "2026-12-31", end: "2027-01-02", greeting: "Happy New Year", line: "Warm wishes from Jorvik Watt in York.", icon: "spark" },
    /* Eid depends on the moon sighting: expected 9 or 10 March 2027. Re-check in early March 2027. */
    { id: "eid-al-fitr", festival: "eid-al-fitr", start: "2027-03-09", end: "2027-03-10", greeting: "Eid Mubarak", line: "Wishing you and your family a joyful Eid.", icon: "moon" },
    { id: "holi", festival: "holi", start: "2027-03-21", end: "2027-03-22", greeting: "Happy Holi", line: "Wishing you a colourful Holi.", icon: "spark" },
    /* Diwali 2027: 29 October, https://publicholidays.co.uk/diwali/ (checked 2027-01-01). */
    { id: "diwali-2027", festival: "diwali", start: "2027-10-27", end: "2027-10-29", greeting: "Happy Diwali", line: "Wishing everyone a bright Festival of Lights.", icon: "diya" },
    { id: "christmas-2027", festival: "christmas", start: "2027-12-21", end: "2027-12-26", greeting: "Merry Christmas", line: "Wishing you and your family a warm and peaceful Christmas.", icon: "star" },
    { id: "new-year-2028", festival: "new-year", start: "2027-12-31", end: "2028-01-02", greeting: "Happy New Year", line: "Warm wishes from Jorvik Watt in York.", icon: "spark" }
  ];

  var icons = {
    diya: '<svg class="fx-ico" viewBox="0 0 48 32" aria-hidden="true" focusable="false"><path d="M24 2c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z"/><path d="M6 18h36c-1 7-8 12-18 12S7 25 6 18z"/></svg>',
    star: '<svg class="fx-ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 2l4 9 10 1-7.5 6.5L25 29l-9-5.5L7 29l2.5-10.5L2 12l10-1z"/></svg>',
    spark: '<svg class="fx-ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 1l3 12 12 3-12 3-3 12-3-12-12-3 12-3z"/></svg>',
    moon: '<svg class="fx-ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M21 3a13 13 0 1 0 8 21A11 11 0 0 1 21 3z"/></svg>'
  };

  function today(now) {
    now = now || new Date();
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    } catch (e) {
      return now.toISOString().slice(0, 10);
    }
  }

  function select(date, forced) {
    var i, f;
    if (forced) {
      for (i = 0; i < festivals.length; i++) {
        if (festivals[i].id === forced) return festivals[i];
      }
      return null;
    }
    for (i = 0; i < festivals.length; i++) {
      f = festivals[i];
      if (date >= f.start && date <= f.end) return f;
    }
    return null;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { festivals: festivals, today: today, select: select };
  }
  if (typeof document === "undefined") return;

  function render() {
    var box = document.getElementById("fx");
    if (!box) return;
    var date = (location.search.match(/[?&]date=(\d{4}-\d\d-\d\d)/) || [])[1] || today();
    var forced = (location.search.match(/[?&]festive=([a-z0-9-]+)/) || [])[1];
    var f = select(date, forced);
    var existing = box.querySelector(".fx");
    if (f && existing && !existing.hidden && existing.getAttribute("data-id") === f.id) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    if (!f) return;

    var banner = document.createElement("div");
    banner.className = "fx fx-" + f.festival;
    banner.setAttribute("data-id", f.id);
    var inner = document.createElement("div");
    inner.className = "fx-in";
    inner.innerHTML = icons[f.icon] || icons.spark;
    var p = document.createElement("p");
    var b = document.createElement("b");
    b.textContent = f.greeting;
    var span = document.createElement("span");
    span.textContent = f.line;
    p.appendChild(b);
    p.appendChild(document.createTextNode(" "));
    p.appendChild(span);
    inner.appendChild(p);
    banner.appendChild(inner);
    box.appendChild(banner);
  }

  render();
  window.addEventListener("pageshow", function (e) { if (e.persisted) render(); });
})();
