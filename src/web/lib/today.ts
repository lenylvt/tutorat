/** Today's date in Paris, "YYYY-MM-DD": the lycée's calendar, whatever the device's time zone. */
export function todayInParis() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}
