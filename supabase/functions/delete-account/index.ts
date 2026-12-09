// Deletes one Estudio account (#26, #187, #17, #41). Each sign-in method (email, Google,
// GitHub) is its own account, stored as a "space" of the Supabase user that
// shares the email. This removes that space's rows and that method's sign-in;
// the auth user goes away only when no method is left.
// The caller is identified only by their own access token; the service role key
// never leaves this function. Rows go first, so a failure never leaves a method
// that still signs in to an account whose data is half gone.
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
const SPACES = ["email", "google", "github"];

// The token is already verified by getUser; its amr claim says how this session
// started. A password session may only delete the email account, an OAuth
// session only a Google or GitHub one (amr does not say which of the two).
function sessionMayDelete(token: string, space: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const methods: string[] = (payload.amr || []).map((a: { method?: string }) => a.method || "");
    if (methods.includes("password")) return space === "email";
    if (methods.includes("oauth")) return space === "google" || space === "github";
    return space === "email"; // email links (otp, recovery, signup) start email sessions
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "unauthorized" }, 401);

  let body: { confirm?: string; space?: string } = {};
  try { body = await req.json(); } catch { /* empty or invalid body */ }
  if (body.confirm !== CONFIRM) return json({ error: "confirmation_required" }, 400);
  const space = body.space || "";
  if (!SPACES.includes(space)) return json({ error: "unknown_account" }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return json({ error: "unauthorized" }, 401);
  if (!sessionMayDelete(token, space)) return json({ error: "wrong_account" }, 403);

  const { error: rowsError } = await admin.from("items").delete().eq("user_id", user.id).eq("space", space);
  if (rowsError) {
    console.error("delete-account: items", rowsError.message);
    return json({ error: "delete_failed" }, 500);
  }
  // Profile and photo of this account (#17). The photo is best effort: a leftover file is
  // unreachable once the user is gone and is removed with the folder below.
  const { error: profileError } = await admin.from("profiles").delete().eq("user_id", user.id).eq("space", space);
  if (profileError) {
    console.error("delete-account: profile", profileError.message);
    return json({ error: "delete_failed" }, 500);
  }
  await admin.storage.from("avatars").remove([`${user.id}/${space}.webp`]).catch(() => {});
  // Browsers subscribed to this account's reminders (#41).
  const { error: pushError } = await admin.from("push_devices").delete().eq("user_id", user.id).eq("space", space);
  if (pushError) {
    console.error("delete-account: push", pushError.message);
    return json({ error: "delete_failed" }, 500);
  }
  const { data: remaining, error: methodError } = await admin.rpc("remove_sign_in_method", { p_user: user.id, p_method: space });
  if (methodError) {
    console.error("delete-account: method", methodError.message);
    return json({ error: "delete_failed" }, 500);
  }
  if (!remaining) {
    const { data: files } = await admin.storage.from("avatars").list(user.id).catch(() => ({ data: [] }));
    if (files?.length) await admin.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`)).catch(() => {});
    const { error: userError } = await admin.auth.admin.deleteUser(user.id);
    if (userError) {
      console.error("delete-account: user", userError.message);
      return json({ error: "delete_failed" }, 500);
    }
  }
  return json({ deleted: true, space });
});
