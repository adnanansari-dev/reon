import "server-only";
import { randomBytes } from "node:crypto";
import { sessionDatabase } from "./supabase";
import { hash } from "./gis-policy";

export class ChallengeLimitError extends Error {
  constructor(public readonly retryAfter: number) {
    super("Sign-in challenge limit reached.");
  }
}

export async function issueChallenge(origin: string) {
  const nonce = randomBytes(32).toString("base64url");
  const csrf = randomBytes(32).toString("base64url");
  // The database owns the clock, cleanup and shared quota across all instances.
  // There is deliberately no fallback to an unrestricted insert if 003 is absent.
  const { data, error } = await sessionDatabase().rpc("vetmate_issue_google_challenge", {
    p_nonce_hash: hash(nonce), p_csrf_hash: hash(csrf), p_origin: origin,
  });
  if (error || typeof data !== "number" || !Number.isInteger(data) || data < 0 || data > 300) {
    throw new Error("Challenge unavailable.");
  }
  if (data > 0) throw new ChallengeLimitError(data);
  return { nonce, csrf, hashedNonce: hash(nonce) };
}

export async function consumeChallenge(nonce: string, csrf: string, origin: string) {
  const { data, error } = await sessionDatabase().rpc("vetmate_consume_google_challenge", {
    p_nonce_hash: hash(nonce), p_csrf_hash: hash(csrf), p_origin: origin,
  });
  if (error || data !== true) throw new Error("Expired sign-in challenge.");
}
