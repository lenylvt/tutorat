const numberFormat = new Intl.NumberFormat("fr-FR");

/** A length of time the way people say it here: "45 min", "3 h", "12 h 30". */
export function formatMinutes(total: number) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  const wholeHours = `${numberFormat.format(hours)} h`;

  return minutes === 0 ? wholeHours : `${wholeHours} ${String(minutes).padStart(2, "0")}`;
}
