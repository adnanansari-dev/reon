import "server-only";
import { randomBytes } from "node:crypto";
import { sessionDatabase } from "./supabase";
import { hash } from "./gis-policy";

export async function issueChallenge(origin: string) {
  const nonce = randomBytes(32).toString("base64url");
  const csrf = randomBytes(32).toString("base64url");
  const { error } = await sessionDatabase().from("vetmate_google_challenges").insert({
    nonce_hash: hash(nonce), csrf_hash: hash(csrf), origin,
    expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
  });
  if (error) throw new Error("Challenge unavailable.");
  return { nonce, csrf, hashedNonce: hash(nonce) };
}

export async function consumeChallenge(nonce: string, csrf: string, origin: string) {
  const { data, error } = await sessionDatabase().rpc("vetmate_consume_google_challenge", {
    p_nonce_hash: hash(nonce), p_csrf_hash: hash(csrf), p_origin: origin,
  });
  if (error || data !== true) throw new Error("Expired sign-in challenge.");
}
