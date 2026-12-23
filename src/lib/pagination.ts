export const PAGE_SIZE = 20;

/** Reads `?page=` from the URL. Anything that is not a sensible page number becomes 1. */
export function parsePage(value: string | string[] | undefined) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

/** First and last row index of a page, for Supabase's `.range()` (both inclusive). */
export function pageRange(page: number): [from: number, to: number] {
  const from = (page - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE - 1];
}

/** PostgREST answers with this error when the page starts after the last row. */
export function isPageOutOfRange(error: { code: string }) {
  return error.code === "PGRST103";
}
