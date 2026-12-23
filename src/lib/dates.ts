/**
 * Dates are handled in UTC everywhere: otherwise what counts as "today" (and "overdue")
 * would depend on where the server runs.
 */
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/** Accepts a timestamp or a date-only string such as "2026-12-31". */
export function formatDate(value: string) {
  return dateFormat.format(new Date(value));
}

/**
 * Today in UTC as "YYYY-MM-DD"; such strings compare correctly with `<`. Everything that
 * decides whether something is overdue uses this, so near midnight a due date can turn
 * overdue a few hours before or after the user's own midnight.
 */
export function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}
