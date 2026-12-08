import { describe, expect, it } from "vite-plus/test";

import { buildIcs } from "./ics";
import type { IcsEvent } from "./ics";

const event: IcsEvent = {
  uid: "lesson-1@tutorat",
  startsAt: new Date("2026-12-09T09:05:00Z"),
  endsAt: new Date("2026-12-09T10:00:00Z"),
  summary: "Tutorat · Maths",
  location: "B12",
  description: "Suites, limites; récurrence\nAvec Léa",
  url: "https://tutorat.test/seances/1",
  isCancelled: false,
};

describe("buildIcs", () => {
  it("ends every line with CRLF and writes UTC times", () => {
    const ics = buildIcs("Tutorat", [event], new Date("2026-12-08T12:00:00Z"));

    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.split("\r\n").every((line) => !line.includes("\n"))).toBe(true);
    expect(ics).toContain("DTSTART:20261209T090500Z\r\n");
    expect(ics).toContain("DTSTAMP:20261208T120000Z\r\n");
    expect(ics).toContain("STATUS:CONFIRMED\r\n");
  });

  it("escapes commas, semicolons and line breaks in text", () => {
    const ics = buildIcs("Tutorat", [event], new Date());

    expect(ics).toContain(String.raw`DESCRIPTION:Suites\, limites\; récurrence\nAvec Léa`);
  });

  it("folds long lines at 75 octets without cutting an accented letter", () => {
    const summary = `Tutorat · ${"é".repeat(60)}`;
    const ics = buildIcs("Tutorat", [{ ...event, summary }], new Date());
    const lines = ics.split("\r\n");
    const start = lines.findIndex((line) => line.startsWith("SUMMARY:"));
    const folded = [lines[start] ?? ""];

    for (const line of lines.slice(start + 1)) {
      if (!line.startsWith(" ")) {
        break;
      }

      folded.push(line);
    }

    expect(folded.length).toBeGreaterThan(1);
    expect(folded.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);

    expect(folded.map((line, index) => (index === 0 ? line : line.slice(1))).join("")).toBe(
      `SUMMARY:${summary}`,
    );
  });

  it("marks a cancelled lesson so subscribed calendars drop it", () => {
    const ics = buildIcs("Tutorat", [{ ...event, isCancelled: true }], new Date());

    expect(ics).toContain("STATUS:CANCELLED\r\n");
  });
});
