// Checks the Web Push encryption against RFC 8291 Appendix A, and that VAPID tokens verify.
// Run: node --test supabase/functions/reminders/webpush.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { b64u, encrypt, newServerKeys, unb64u, vapid } from "./webpush.ts";

// Every value below is the published example from RFC 8291 Appendix A; none is a real key.
const RFC = {
  plaintext: "V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24",
  asPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", // gitleaks:allow (RFC 8291 example key, public)
  uaPublic: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  auth: "BTBZMqHH6r4Tts7J_aSIgg", // gitleaks:allow (RFC 8291 example, public)
  header: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  ciphertext: "8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ",
};

async function rfcServerPair(): Promise<CryptoKeyPair> {
  const pub = unb64u(RFC.asPublic);
  const jwk = { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: RFC.asPrivate, ext: true };
  const privateKey = await crypto.subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const publicKey = await crypto.subtle.importKey("raw", pub, { name: "ECDH", namedCurve: "P-256" }, true, []);
  return { privateKey, publicKey };
}

test("encryption matches RFC 8291 Appendix A byte for byte", async () => {
  const body = await encrypt(unb64u(RFC.plaintext), unb64u(RFC.uaPublic), unb64u(RFC.auth), await rfcServerPair(), unb64u(RFC.salt));
  assert.equal(b64u(body), b64u(new Uint8Array([...unb64u(RFC.header), ...unb64u(RFC.ciphertext)])));
});

test("VAPID token is a valid ES256 JWT for the push service origin", async () => {
  const keys = await newServerKeys();
  const header = await vapid("https://push.example.net/send/abc", keys, "mailto:push@example.invalid", 1_000_000_000_000);
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
  assert.ok(m, header);
  const claims = JSON.parse(new TextDecoder().decode(unb64u(m[2])));
  assert.equal(claims.aud, "https://push.example.net");
  assert.equal(claims.exp, 1_000_000_000 + 12 * 3600);
  assert.equal(m[4], keys.publicRaw);
  const pub = await crypto.subtle.importKey("raw", unb64u(keys.publicRaw), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, unb64u(m[3]), new TextEncoder().encode(m[1] + "." + m[2]));
  assert.ok(ok);
});
