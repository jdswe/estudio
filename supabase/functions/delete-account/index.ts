// Deletes the signed-in user's account and every row they own (#26).
// The caller is identified only by their own access token; the service role key
// never leaves this function. items.user_id cascades on delete, but the rows are
// removed explicitly first so a failure leaves the account intact, not half-deleted.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// The client must send this exact word: a stray or replayed call with only a token does nothing.
const CONFIRM = "DELETE";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "unauthorized" }, 401);

  let body: { confirm?: string } = {};
  try { body = await req.json(); } catch { /* empty or invalid body */ }
  if (body.confirm !== CONFIRM) return json({ error: "confirmation_required" }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return json({ error: "unauthorized" }, 401);

  const { error: rowsError } = await admin.from("items").delete().eq("user_id", user.id);
  if (rowsError) {
    console.error("delete-account: items", rowsError.message);
    return json({ error: "delete_failed" }, 500);
  }
  const { error: userError } = await admin.auth.admin.deleteUser(user.id);
  if (userError) {
    console.error("delete-account: user", userError.message);
    return json({ error: "delete_failed" }, 500);
  }
  return json({ deleted: true });
});
