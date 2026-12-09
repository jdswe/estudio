// What every Estudio Edge Function answers the same way: CORS, JSON replies and the
// caller's bearer token. Each function names the methods it accepts.

export interface Http {
  /** Headers every reply carries, so browsers may read it. */
  cors: Record<string, string>;
  /** A JSON reply with CORS headers. */
  json: (body: unknown, status?: number) => Response;
  /** The answer to a CORS preflight, or null when [req] is not one. */
  preflight: (req: Request) => Response | null;
}

export function http(methods: string): Http {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": `${methods}, OPTIONS`,
  };
  return {
    cors,
    json: (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } }),
    preflight: (req) => (req.method === "OPTIONS" ? new Response("ok", { headers: cors }) : null),
  };
}

/** The access token from "Authorization: Bearer <token>", or "" when there is none. */
export function bearer(req: Request): string {
  return (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
}
