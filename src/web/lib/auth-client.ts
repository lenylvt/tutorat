import { adminClient, emailOTPClient, magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/**
 * Sign-out, the e-mailed code and the link's token go through Better Auth; the sign-in mail itself
 * is asked through our own route, which puts the link and the code in one message.
 */
export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [adminClient(), emailOTPClient(), magicLinkClient()],
});
