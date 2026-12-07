import { hc } from "hono/client";

import type { AppType } from "../../api/index";

export const api = hc<AppType>("/");
