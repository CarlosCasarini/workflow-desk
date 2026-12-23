import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { buttonVariants } from "@/components/ui/button";
import { listActivity } from "@/features/activity/queries";
import {
  ENTITY_NOUNS,
  ENTITY_TYPES,
  ENTITY_TYPE_LABELS,
  entityTypeSchema,
} from "@/features/activity/schema";
import { formatDateTime, formatRelative } from "@/lib/dates";
import { parsePage } from "@/lib/pagination";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  const params = await searchParams;
  const type = entityTypeSchema.safeParse(params.type).data;
  const { rows, total, page } = await listActivity({ type, page: parsePage(params.page) });

  const filters = [
    { label: "All", value: undefined, href: "/activity" },
    ...ENTITY_TYPES.map((value) => ({
      label: ENTITY_TYPE_LABELS[value],
      value,
      href: `/activity?type=${value}`,
    })),
  ];

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Activity</h1>

      <nav aria-label="Filter by type" className="flex flex-wrap gap-2">
        {filters.map(({ label, value, href }) => (
          <Link
            key={href}
            href={href}
            aria-current={value === type ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: value === type ? "default" : "secondary", size: "sm" }),
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="text-muted-foreground">
          {type ? "No activity of this type yet." : "No activity yet."}
        </p>
      ) : (
        <>
          <ul className="divide-y rounded-lg border">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="break-words">
                    <span className="font-medium">{row.actor}</span> {row.verb}{" "}
                    {row.entityType && ENTITY_NOUNS[row.entityType]}{" "}
                    {row.href ? (
                      <Link href={row.href} className="font-medium underline underline-offset-4">
                        {row.label}
                      </Link>
                    ) : (
                      <span className="font-medium">{row.label}</span>
                    )}
                  </p>
                  {row.changedFields.length > 0 && (
                    <p className="text-muted-foreground">
                      Changed: {row.changedFields.join(", ")}
                    </p>
                  )}
                </div>
                <time
                  dateTime={row.createdAt}
                  title={formatDateTime(row.createdAt)}
                  className="shrink-0 text-muted-foreground"
                >
                  {formatRelative(row.createdAt)}
                </time>
              </li>
            ))}
          </ul>
          <Pagination page={page} total={total} pathname="/activity" params={{ type }} />
        </>
      )}
    </div>
  );
}
