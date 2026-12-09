// Reminders when Estudio is closed (#41).
//  GET  -> the Web Push public key browsers subscribe with (sets the service up on first use).
//  POST -> the pg_cron tick, authorised by the token only the database knows: works out
//          what is due for every account with a subscribed browser and sends it once.
// The VAPID private key and the cron token are created here and stored in the private
// schema; they are never sent to clients or logged.
import { createClient } from "npm:@supabase/supabase-js@2";
import { b64u, newServerKeys, send, type ServerKeys } from "./webpush.ts";
import { dueReminders, type Row } from "./due.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_BASE, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SUBJECT = "https://jdswe.github.io/estudio/";

let config: { vapid: ServerKeys; cron_token: string } | null = null;
async function loadConfig() {
  if (config) return config;
  const fresh = await newServerKeys();
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  // Inserts only if nothing is stored yet, and always returns what is stored.
  const { data, error } = await admin.rpc("push_config_init", { p_vapid: fresh, p_token: token, p_url: `${URL_BASE}/functions/v1/reminders` });
  if (error || !data) throw new Error("config: " + (error?.message ?? "empty"));
  config = data as { vapid: ServerKeys; cron_token: string };
  return config;
}

function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

interface Device { user_id: string; space: string; endpoint: string; p256dh: string; auth: string; tz: string; lang: string; updated_at: string }

async function tick(cfg: { vapid: ServerKeys }) {
  const { data: devices, error } = await admin.from("push_devices").select("user_id, space, endpoint, p256dh, auth, tz, lang, updated_at").limit(5000);
  if (error) throw new Error("devices: " + error.message);
  const accounts = new Map<string, Device[]>();
  for (const d of devices as Device[]) {
    const k = d.user_id + ":" + d.space;
    accounts.set(k, [...(accounts.get(k) ?? []), d]);
  }
  let sent = 0, gone = 0;
  const now = Date.now();
  for (const list of accounts.values()) {
    const { user_id, space } = list[0];
    const { data: rows, error: rowsError } = await admin.from("items").select("id, kind, data")
      .eq("user_id", user_id).eq("space", space).eq("deleted", false).in("kind", ["setting", "class", "event", "task"]).limit(5000);
    if (rowsError) { console.error("reminders: items", rowsError.message); continue; }
    // The most recently used browser says which time zone and language the account is in.
    const latest = list.reduce((a, b) => (a.updated_at > b.updated_at ? a : b));
    for (const r of dueReminders(rows as Row[], latest.tz, latest.lang, now)) {
      const { data: claimed } = await admin.rpc("claim_reminder", { p_user: user_id, p_space: space, p_key: r.key });
      if (!claimed) continue;
      for (const d of list) {
        try {
          const status = await send(d, { title: r.title, body: r.body, url: r.url, tag: r.key }, cfg.vapid, SUBJECT);
          if (status === 404 || status === 410) {
            await admin.from("push_devices").delete().eq("user_id", d.user_id).eq("space", d.space).eq("endpoint", d.endpoint);
            gone++;
          } else if (status >= 400) console.error("reminders: push status", status);
          else sent++;
        } catch (e) {
          console.error("reminders: push failed", (e as Error).message.slice(0, 200));
        }
      }
    }
  }
  return { accounts: accounts.size, sent, gone };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const cfg = await loadConfig();
    if (req.method === "GET") return json({ publicKey: cfg.vapid.publicRaw });
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    if (!sameToken(req.headers.get("x-cron-token") ?? "", cfg.cron_token)) return json({ error: "unauthorized" }, 401);
    return json(await tick(cfg));
  } catch (e) {
    console.error("reminders:", (e as Error).message.slice(0, 300));
    return json({ error: "failed" }, 500);
  }
});
