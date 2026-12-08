import { sql } from "drizzle-orm";
import type { AnyColumn } from "drizzle-orm";

/**
 * `column IN (values)` with the whole list bound as one JSON parameter. D1 refuses a statement
 * with more than 100 parameters, and inArray binds one per value; local SQLite allows thousands,
 * so only production would fail.
 */
export function inList(column: AnyColumn, values: ReadonlyArray<string | number>) {
  return sql`${column} in (select value from json_each(${JSON.stringify(values)}))`;
}
