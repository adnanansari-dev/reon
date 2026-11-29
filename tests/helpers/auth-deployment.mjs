import * as redirects from "../../lib/auth/redirects.ts";
import { loadTypeScript } from "./load-typescript.mjs";

export const { authenticationOrigin } = loadTypeScript("../../lib/auth/deployment.ts", {
  "server-only": {}, "./redirects": redirects,
});
