import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Sign-out and "voir comme" go through Better Auth; the magic link is asked through our own route. */
export const authClient = createAuthClient({ basePath: "/api/auth", plugins: [adminClient()] });
