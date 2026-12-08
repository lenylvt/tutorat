// A cell a spreadsheet would read as a formula; a name typed as "=HYPERLINK(…)" must stay text.
const FORMULA_START = /^[=+\-@\t\r]/u;

function cell(value: string | number | null) {
  if (value === null) {
    return "";
  }

  const text = typeof value === "number" ? String(value) : value;
  const safe = FORMULA_START.test(text) ? `'${text}` : text;

  return /[";\r\n]/u.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/**
 * A table as CSV for Excel in French: semicolons (the comma is the decimal mark), Windows line
 * ends and a byte order mark, without which Excel reads accents as garbage.
 */
export function toCsv(
  header: ReadonlyArray<string>,
  rows: ReadonlyArray<ReadonlyArray<string | number | null>>,
) {
  const lines = [header, ...rows].map((row) => row.map(cell).join(";"));

  return `﻿${lines.join("\r\n")}\r\n`;
}
