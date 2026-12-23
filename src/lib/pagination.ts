export const PAGE_SIZE = 20;

/** Reads `?page=` from the URL. Anything that is not a sensible page number becomes 1. */
export function parsePage(value: string | string[] | undefined) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

type QueryResult<Row> = {
  data: Row[] | null;
  count: number | null;
  error: { code: string; message: string } | null;
};

export type Page<Row> = { rows: Row[]; total: number; page: number };

/**
 * Loads one page. `runQuery` must build a new query on each call, count with
 * `{ count: "exact" }` and end with `.range(from, to)`.
 *
 * When the page is past the end (old link, or rows were deleted), it returns the last
 * page that exists; `page` in the result is the one actually returned. PostgREST reports
 * that case as an error (PGRST103) or as an empty list, depending on where it starts.
 */
export async function fetchPage<Row>(
  page: number,
  runQuery: (from: number, to: number) => PromiseLike<QueryResult<Row>>,
): Promise<Page<Row>> {
  const run = (target: number) => runQuery((target - 1) * PAGE_SIZE, target * PAGE_SIZE - 1);

  let current = page;
  let result = await run(current);

  const isPastEnd = result.error?.code === "PGRST103" || result.data?.length === 0;
  if (page > 1 && isPastEnd) {
    current = 1;
    result = await run(current);
    const lastPage = Math.ceil((result.count ?? 0) / PAGE_SIZE);
    if (lastPage > 1) {
      current = lastPage;
      result = await run(current);
    }
  }

  if (result.error) throw new Error("Could not load the list.", { cause: result.error });
  return { rows: result.data ?? [], total: result.count ?? 0, page: current };
}
