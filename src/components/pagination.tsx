import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/pagination";

type PaginationProps = {
  page: number;
  total: number;
  pathname: string;
  /** Current filters, kept in the links. Empty values are left out. */
  params: Record<string, string | undefined>;
};

export function Pagination({ page, total, pathname, params }: PaginationProps) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);

  function hrefFor(target: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground">
        Showing {first}–{last} of {total}
      </p>
      <div className="flex gap-2">
        <PageLink href={page > 1 ? hrefFor(page - 1) : null}>Previous</PageLink>
        <PageLink href={last < total ? hrefFor(page + 1) : null}>Next</PageLink>
      </div>
    </nav>
  );
}

/** Without an href, it stays visible but disabled. */
function PageLink({ href, children }: { href: string | null; children: string }) {
  const className = cn(buttonVariants({ variant: "outline", size: "sm" }));
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <span aria-disabled="true" className={cn(className, "pointer-events-none opacity-50")}>
      {children}
    </span>
  );
}
