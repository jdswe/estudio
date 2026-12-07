/* Google Calendar links and the .ics export. Exposes window.ICS.
   app.js fills ICS.hooks with the data and the download helper. */
(function () {
  "use strict";
  var U = window.U, toMin = U.toMin, fromMin = U.fromMin, dkey = U.dkey, addDays = U.addDays;
  function gcalLink(t) {
    var st = t.data.time || "08:00", ymd = t.data.due.replace(/-/g, ""), sMin = toMin(st), eMin = Math.min(sMin + 30, 1439);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(t.data.title) +
      "&dates=" + ymd + "T" + st.replace(":", "") + "00/" + ymd + "T" + fromMin(eMin).replace(":", "") + "00&details=" + encodeURIComponent((t.data.subject ? t.data.subject + "\n" : "") + (t.data.url || t.data.notes || ""));
  }
  function exportICS() {
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Estudio//EN"], today = new Date(), byday = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    function clean(s) { return String(s || "").replace(/[,;\n]/g, " "); }
    hooks.classes().forEach(function (c) {
      var ymd = dkey(addDays(today, (c.data.day - today.getDay() + 7) % 7)).replace(/-/g, "");
      L.push("BEGIN:VEVENT", "UID:" + c.id + "@estudio", "DTSTAMP:" + ymd + "T000000", "DTSTART:" + ymd + "T" + c.data.start.replace(":", "") + "00", "DTEND:" + ymd + "T" + c.data.end.replace(":", "") + "00",
        "RRULE:FREQ=WEEKLY;BYDAY=" + byday[c.data.day], "SUMMARY:" + clean(c.data.name), c.data.room ? "LOCATION:" + clean(c.data.room) : "", "BEGIN:VALARM", "TRIGGER:-PT" + hooks.settings().remindClass + "M", "ACTION:DISPLAY", "DESCRIPTION:Class", "END:VALARM", "END:VEVENT");
    });
    hooks.events().forEach(function (ev) {
      var ymd = ev.data.date.replace(/-/g, "");
      L.push("BEGIN:VEVENT", "UID:" + ev.id + "@estudio", "DTSTAMP:" + ymd + "T000000", "DTSTART:" + ymd + "T" + ev.data.start.replace(":", "") + "00", "DTEND:" + ymd + "T" + ev.data.end.replace(":", "") + "00", "SUMMARY:" + clean(ev.data.title), "END:VEVENT");
    });
    hooks.tasks().forEach(function (t) {
      if (!t.data.due) return; var ymd = t.data.due.replace(/-/g, ""), st = t.data.time || "08:00";
      L.push("BEGIN:VEVENT", "UID:" + t.id + "@estudio", "DTSTAMP:" + ymd + "T000000", "DTSTART:" + ymd + "T" + st.replace(":", "") + "00", "DTEND:" + ymd + "T" + fromMin(Math.min(toMin(st) + 15, 1439)).replace(":", "") + "00",
        "SUMMARY:" + clean(t.data.title), "BEGIN:VALARM", "TRIGGER:-PT" + hooks.settings().remindTask + "M", "ACTION:DISPLAY", "DESCRIPTION:Due", "END:VALARM", "END:VEVENT");
    });
    L.push("END:VCALENDAR");
    hooks.download("estudio.ics", L.filter(Boolean).join("\r\n"), "text/calendar");
  }

  var ICS = {
    gcalLink: gcalLink, exportICS: exportICS,
    hooks: { classes: function () { return []; }, events: function () { return []; }, tasks: function () { return []; }, settings: function () { return {}; }, download: function () { } }
  };
  window.ICS = ICS;
})();
