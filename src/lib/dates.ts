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

/** The date `days` from today, in UTC, as "YYYY-MM-DD". */
export function daysFromTodayUtc(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Whole days from today to `date`, both "YYYY-MM-DD" in UTC; negative when it has passed. */
export function daysUntil(date: string) {
  return Math.round((Date.parse(date) - Date.parse(todayUtc())) / 86_400_000);
}

const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const longDateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});
const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** For example "Thu". */
export const formatWeekday = (date: string) => weekdayFormat.format(new Date(date));
/** For example "Thursday, December 31". */
export const formatLongDate = (date: string) => longDateFormat.format(new Date(date));
/** For example "Dec 31". */
export const formatShortDate = (date: string) => shortDateFormat.format(new Date(date));

const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/** For example "Dec 31, 2026, 3:04 PM UTC". */
export function formatDateTime(value: string) {
  return `${dateTimeFormat.format(new Date(value))} UTC`;
}

const relativeFormat = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

/** For example "5 minutes ago" or "yesterday"; after 30 days, the date itself. */
export function formatRelative(value: string) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return relativeFormat.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relativeFormat.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  return days <= 30 ? relativeFormat.format(-days, "day") : formatDate(value);
}
