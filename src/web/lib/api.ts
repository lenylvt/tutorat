import { hc } from "hono/client";

import type { AppType } from "../../api/index";
import { actForHeaders } from "./act-for-target";

export const api = hc<AppType>("/", { headers: actForHeaders });
