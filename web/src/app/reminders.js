/* Class and deadline reminders while the app is open. When the server sends push reminders to this
   browser (#41) they are skipped here, so nothing arrives twice. */
import { T } from "../core/i18n.js";
import { Q } from "../core/queries.js";
import { S } from "../core/store.js";
import { Sync } from "../core/sync.js";
import { U } from "../core/util.js";
import { LS } from "../shared/ui/dom.js";
import { SOUND } from "../shared/ui/sound.js";

const dkey = U.dkey;
const nextItem = Q.nextItem;
const notify = SOUND.notify;
const taskDueMs = Q.taskDueMs;
const tasksOpen = Q.tasksOpen;

// ===================== recordatorios =====================
var notified = JSON.parse(LS.getItem("es.notified") || "{}");

function checkReminders() {
  if (Sync.push.on()) return; // the server sends them to this browser (#41)
  var s = S(), nowMs = Date.now(), k = dkey(), nx = nextItem();
  if (nx && !nx.now && nx.inMin > 0 && nx.inMin <= s.remindClass) {
    var key = "c" + nx.id + k + nx.start;
    if (!notified[key]) { notified[key] = 1; notify(T("class_in", { n: nx.inMin }), nx.title + (nx.sub ? " · " + nx.sub : "")); }
  }
  tasksOpen().forEach(function (t) {
    var left = (taskDueMs(t) - nowMs) / 60000;
    if (left > 0 && left <= s.remindTask) {
      var key2 = "t" + t.id + t.data.due + t.data.time;
      if (!notified[key2]) { notified[key2] = 1; notify(T("due_soon", { t: t.data.title }), t.data.time ? T("due_at", { t: t.data.time }) : T("due_today_s")); }
    }
  });
  LS.setItem("es.notified", JSON.stringify(notified));
}

export { checkReminders, notified };
