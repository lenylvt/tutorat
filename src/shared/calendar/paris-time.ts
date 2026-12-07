// The lycée runs on Paris time while Workers run on UTC: every slot time goes through here.
const TIME_ZONE = "Europe/Paris";

const partsFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parisParts(at: Date) {
  const parts = Object.fromEntries(
    partsFormat.formatToParts(at).map((part) => [part.type, part.value]),
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/** The Paris calendar day of an instant. */
export function parisDate(at: Date) {
  return parisParts(at).date;
}

/** The Paris wall-clock time "HH:MM" of an instant. */
export function parisTime(at: Date) {
  return parisParts(at).time;
}

/** The instant of a Paris wall-clock time on a given day. */
export function parisInstant(date: string, time: string) {
  const guess = new Date(`${date}T${time}:00Z`);
  const shown = parisParts(guess);
  const drift = new Date(`${shown.date}T${shown.time}:00Z`).getTime() - guess.getTime();

  return new Date(guess.getTime() - drift);
}
