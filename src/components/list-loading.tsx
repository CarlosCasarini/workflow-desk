import { Skeleton } from "@/components/ui/skeleton";

/**
 * Placeholder for list pages. Use it in a `loading.tsx` inside a `(list)` route group,
 * never above a detail page: a loading file starts the response with status 200, so
 * notFound() in the pages below it could no longer answer with a real 404.
 */
export function ListLoading() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading...</span>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
