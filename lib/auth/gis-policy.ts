import { createHash, timingSafeEqual } from "node:crypto";

export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const challengeCookie = (origin: string) => `vetmate-gis-challenge-${new URL(origin).port || "production"}`;
export const csrfCookie = (origin: string) => `vetmate-gis-csrf-${new URL(origin).port || "production"}`;

export function equalTokens(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
