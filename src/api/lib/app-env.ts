import type { Db } from "./db";
import type { Viewer } from "./viewer";

export type AppEnv = {
  Bindings: Env;
  Variables: {
    db: Db;
    viewer: Viewer | null;
    /** The team member acting for `viewer`, or null when people act for themselves. */
    actor: Viewer | null;
  };
};
