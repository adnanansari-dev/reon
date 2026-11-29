import "server-only";
import { appOrigin } from "./redirects";

// Preview deployments intentionally have no authentication capability. Every
// other deployment must pass the existing origin policy; configuration errors
// must never silently turn production into an anonymous deployment.
export function authenticationOrigin() {
  if (process.env.VERCEL_ENV === "preview") return null;
  return appOrigin();
}
