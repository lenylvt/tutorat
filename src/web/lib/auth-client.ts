import { adminClient, emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/**
 * Sign-out, "voir comme" and the e-mailed code go through Better Auth; the sign-in mail itself is
 * asked through our own route, which puts the link and the code in one message.
 */
export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [adminClient(), emailOTPClient()],
});
