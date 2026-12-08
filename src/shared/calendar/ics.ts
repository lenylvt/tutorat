/** One event of an iCalendar file (RFC 5545). */
export type IcsEvent = {
  uid: string;
  startsAt: Date;
  endsAt: Date;
  summary: string;
  location: string | null;
  description: string | null;
  url: string | null;
  isCancelled: boolean;
};

const CRLF = "\r\n";
const FIRST_LINE_OCTETS = 75;
const encoder = new TextEncoder();

// UTC with a Z, so no VTIMEZONE block is needed: every calendar app shows it in local time.
function icsDate(date: Date) {
  return date
    .toISOString()
    .replaceAll(/[-:]/gu, "")
    .replace(/\.\d{3}/u, "");
}

// RFC 5545 §3.3.11: backslash, semicolon, comma and line breaks are escaped in text values.
function icsText(text: string) {
  return text
    .replaceAll("\\", String.raw`\\`)
    .replaceAll(";", String.raw`\;`)
    .replaceAll(",", String.raw`\,`)
    .replaceAll(/\r?\n/gu, String.raw`\n`);
}

// RFC 5545 §3.1: lines over 75 octets continue on lines that start with a space, which counts
// toward the 75. Cut between characters, never inside an accented letter's UTF-8 bytes.
function fold(line: string) {
  const parts: Array<string> = [];
  let current = "";
  let size = 0;

  for (const character of line) {
    const width = encoder.encode(character).length;
    const limit = parts.length === 0 ? FIRST_LINE_OCTETS : FIRST_LINE_OCTETS - 1;

    if (size + width > limit) {
      parts.push(current);

      current = "";

      size = 0;
    }

    current += character;

    size += width;
  }

  parts.push(current);

  return parts.join(`${CRLF} `);
}

function eventLines(event: IcsEvent, stamp: string) {
  return [
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsDate(event.startsAt)}`,
    `DTEND:${icsDate(event.endsAt)}`,
    `SUMMARY:${icsText(event.summary)}`,
    ...(event.location === null ? [] : [`LOCATION:${icsText(event.location)}`]),
    ...(event.description === null ? [] : [`DESCRIPTION:${icsText(event.description)}`]),
    ...(event.url === null ? [] : [`URL:${event.url}`]),
    `STATUS:${event.isCancelled ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
  ];
}

/** A whole calendar file: lines joined by CRLF, folded at 75 octets, as calendar apps expect. */
export function buildIcs(name: string, events: ReadonlyArray<IcsEvent>, now: Date) {
  const stamp = icsDate(now);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tutorat//Agenda//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsText(name)}`,
    // How often a subscribed calendar should look again: a lesson can move within the day.
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...events.flatMap((event) => eventLines(event, stamp)),
    "END:VCALENDAR",
  ];

  return `${lines.map(fold).join(CRLF)}${CRLF}`;
}
