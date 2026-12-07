import { createFileRoute } from "@tanstack/react-router";

import { ProfilePage } from "@/web/features/profile";

export const Route = createFileRoute("/_app/profil")({ component: ProfilePage });
