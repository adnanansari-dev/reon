export const ssrOptions = () => ({ path: "/", httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge: 90 * 86400 });
// Only parse after verifying this exact token with getUser.
export function verifiedSessionId(token: string) {
  try {
    const id: unknown = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).session_id;
    if (typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return id;
  } catch { /* Reject without exposing tokens. */ }
  throw new Error("Invalid provider session.");
}
