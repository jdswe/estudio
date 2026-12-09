// Which reminders are due right now for one account (#41). Same rules as the web's
// in-page reminders: a class or calendar block `remindClass` minutes before it starts,
// an open task `remindTask` minutes before it is due. Times in items are wall-clock
// times in the user's time zone, so "now" is converted to that zone first.

export interface Row { id: string; kind: string; data: Record<string, unknown> }
export interface Reminder { key: string; title: string; body: string; url: string }

const TEXT: Record<string, { classIn: string; dueSoon: string; dueAt: string; dueToday: string }> = {
  en: { classIn: "Class in {n} min", dueSoon: "Due soon: {t}", dueAt: "Due at {t}", dueToday: "Due today" },
  es: { classIn: "Clase en {n} min", dueSoon: "Entrega pronto: {t}", dueAt: "Vence a las {t}", dueToday: "Vence hoy" },
  pt: { classIn: "Aula em {n} min", dueSoon: "Prazo próximo: {t}", dueAt: "Vence às {t}", dueToday: "Vence hoje" },
};

const toMin = (t: unknown) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? ""));
  return m ? +m[1] * 60 + +m[2] : NaN;
};
const str = (v: unknown, max = 120) => String(v ?? "").slice(0, max);
const clampLead = (v: unknown, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 180) : fallback;
};

/** Local date ("YYYY-MM-DD"), weekday (0 = Sunday) and minute of day in [tz]. */
export function localNow(nowMs: number, tz: string): { date: string; weekday: number; minute: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(new Date(nowMs));
  } catch {
    return localNow(nowMs, "UTC");
  }
  const p = (t: string) => parts.find((x) => x.type === t)!.value;
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p("weekday"));
  return { date: `${p("year")}-${p("month")}-${p("day")}`, weekday, minute: +p("hour") * 60 + +p("minute") };
}

function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000);

export function dueReminders(rows: Row[], tz: string, lang: string, nowMs: number): Reminder[] {
  const t = TEXT[lang] ?? TEXT.en;
  const setting = rows.find((r) => r.kind === "setting")?.data ?? {};
  const leadClass = clampLead(setting.remindClass, 10);
  const leadTask = clampLead(setting.remindTask, 60);
  const now = localNow(nowMs, tz);
  const out: Reminder[] = [];

  // Classes repeat weekly; calendar blocks have a date. Look at today and tomorrow (leads are at most 3 h).
  for (let offset = 0; offset <= 1; offset++) {
    const date = addDays(now.date, offset);
    const weekday = (now.weekday + offset) % 7;
    for (const r of rows) {
      const isClass = r.kind === "class" && Number(r.data.day) === weekday;
      const isEvent = r.kind === "event" && r.data.date === date;
      if (!isClass && !isEvent) continue;
      const start = toMin(r.data.start);
      if (Number.isNaN(start)) continue;
      const inMin = offset * 1440 + start - now.minute;
      if (inMin <= 0 || inMin > leadClass) continue;
      const title = str(isClass ? r.data.name : r.data.title);
      const sub = str(isClass ? r.data.room : r.data.notes, 80);
      out.push({ key: `c:${r.id}:${date}:${str(r.data.start, 5)}`, title: t.classIn.replace("{n}", String(inMin)), body: title + (sub ? " · " + sub : ""), url: "./#calendario" });
    }
  }

  for (const r of rows) {
    if (r.kind !== "task" || r.data.done || typeof r.data.due !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.data.due)) continue;
    const time = r.data.time ? str(r.data.time, 5) : "";
    const dueMin = toMin(time || "23:59");
    if (Number.isNaN(dueMin)) continue;
    const left = daysBetween(now.date, r.data.due) * 1440 + dueMin - now.minute;
    if (left <= 0 || left > leadTask) continue;
    out.push({ key: `t:${r.id}:${r.data.due}:${time}`, title: t.dueSoon.replace("{t}", str(r.data.title)), body: time ? t.dueAt.replace("{t}", time) : t.dueToday, url: "./#tareas" });
  }
  return out;
}
