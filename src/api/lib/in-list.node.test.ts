import { DatabaseSync } from "node:sqlite";

import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { describe, expect, it } from "vite-plus/test";

import { inList } from "./in-list";

const notes = sqliteTable("notes", { id: text("id").primaryKey() });

// A real SQLite engine behind Drizzle's proxy driver, recording how many parameters each statement binds.
function openDatabase() {
  const sqlite = new DatabaseSync(":memory:");
  const boundCounts: Array<number> = [];

  sqlite.exec("create table notes (id text primary key)");

  const insert = sqlite.prepare("insert into notes (id) values (?)");

  for (let index = 0; index < 1000; index += 1) {
    insert.run(`note-${index}`);
  }

  const db = drizzle(async (query, params) => {
    boundCounts.push(params.length);

    const rows = sqlite.prepare(query).all(...params.map(String));

    return { rows: rows.map((row) => Object.values(row)) };
  });

  return { db, boundCounts };
}

describe("inList", () => {
  it("matches every listed value with one bound parameter, under D1's limit of 100", async () => {
    const { db, boundCounts } = openDatabase();
    const wanted = Array.from({ length: 300 }, (_, index) => `note-${index * 2}`);

    const rows = await db.select().from(notes).where(inList(notes.id, wanted));

    expect(rows.map((row) => row.id).toSorted()).toEqual(wanted.toSorted());
    expect(boundCounts).toEqual([1]);
  });

  it("matches nothing for an empty list", async () => {
    const { db } = openDatabase();

    expect(await db.select().from(notes).where(inList(notes.id, []))).toEqual([]);
  });
});
