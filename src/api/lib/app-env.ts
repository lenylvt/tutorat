import type { Db } from "./db";
import type { Viewer } from "./viewer";

export type AppEnv = {
  Bindings: Env;
  Variables: { db: Db; viewer: Viewer | null; impersonatedBy: string | null };
};
