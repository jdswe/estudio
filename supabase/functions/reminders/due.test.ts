// Run: node --test supabase/functions/reminders/due.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { dueReminders, localNow } from "./due.ts";

// 2026-12-09 is a Wednesday. 14:00 in Bogotá (UTC-5) is 19:00 UTC.
const NOW = Date.parse("2026-12-09T19:00:00Z");
const TZ = "America/Bogota";

test("now is read in the user's time zone", () => {
  assert.deepEqual(localNow(NOW, TZ), { date: "2026-12-09", weekday: 3, minute: 14 * 60 });
  assert.deepEqual(localNow(NOW, "Not/AZone"), { date: "2026-12-09", weekday: 3, minute: 19 * 60 });
});

test("a class inside its lead time is due once per occurrence, outside it is not", () => {
  const rows = [
    { id: "s", kind: "setting", data: { remindClass: 15 } },
    { id: "a", kind: "class", data: { day: 3, start: "14:10", end: "15:00", name: "Physics", room: "B2" } },
    { id: "b", kind: "class", data: { day: 3, start: "14:30", name: "Late" } },
    { id: "c", kind: "class", data: { day: 4, start: "14:10", name: "Tomorrow" } },
    { id: "d", kind: "class", data: { day: 3, start: "13:50", name: "Started" } },
  ];
  const due = dueReminders(rows, TZ, "es", NOW);
  assert.deepEqual(due, [{ key: "c:a:2026-12-09:14:10", title: "Clase en 10 min", body: "Physics · B2", url: "./#calendario" }]);
});

test("calendar blocks after midnight count from the next day", () => {
  const late = Date.parse("2026-12-10T04:55:00Z"); // 23:55 in Bogotá
  const rows = [{ id: "e", kind: "event", data: { date: "2026-12-10", start: "00:05", title: "Exam" } }];
  assert.equal(dueReminders(rows, TZ, "en", late)[0].title, "Class in 10 min");
});

test("open tasks are due within remindTask; done, late and far ones are not", () => {
  const rows = [
    { id: "s", kind: "setting", data: { remindTask: 60 } },
    { id: "t1", kind: "task", data: { title: "Essay", due: "2026-12-09", time: "14:45" } },
    { id: "t2", kind: "task", data: { title: "Done", due: "2026-12-09", time: "14:45", done: true } },
    { id: "t3", kind: "task", data: { title: "Late", due: "2026-12-09", time: "13:00" } },
    { id: "t4", kind: "task", data: { title: "Tonight", due: "2026-12-09" } },
  ];
  assert.deepEqual(dueReminders(rows, TZ, "en", NOW), [{ key: "t:t1:2026-12-09:14:45", title: "Due soon: Essay", body: "Due at 14:45", url: "./#tareas" }]);
});

test("bad settings fall back to defaults and are capped", () => {
  const rows = [
    { id: "s", kind: "setting", data: { remindClass: "lots", remindTask: 99999 } },
    { id: "a", kind: "class", data: { day: 3, start: "14:10", name: "A" } },
    { id: "t", kind: "task", data: { title: "Big", due: "2026-12-09", time: "16:59" } },
  ];
  assert.equal(dueReminders(rows, TZ, "en", NOW).length, 2);
});
