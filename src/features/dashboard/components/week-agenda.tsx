import { cn } from "cn";
import Link from "next/link";

import { daysFromTodayUtc, formatWeekday } from "@/lib/dates";

type Deadline = {
  href: string;
  label: string;
  detail: string;
  due_date: string | null;
  isProject: boolean;
};

/** Today and the next 7 days: columns on a wide screen, and a list without empty days on a phone. */
export function WeekAgenda({ items }: { items: Deadline[] }) {
  const days = Array.from({ length: 8 }, (_, offset) => {
    const date = daysFromTodayUtc(offset);
    return { date, isToday: offset === 0, items: items.filter((item) => item.due_date === date) };
  });

  return (
    <ol className="grid gap-1.5 lg:grid-cols-8">
      {days.map(({ date, isToday, items }) => (
        <li
          key={date}
          className={cn(
            "flex min-w-0 gap-3 rounded-lg p-2.5 lg:min-h-44 lg:flex-col",
            isToday ? "bg-highlight text-highlight-foreground" : "bg-muted",
            items.length === 0 && "max-lg:hidden",
          )}
        >
          <time
            dateTime={date}
            className="flex w-14 shrink-0 flex-col lg:w-auto lg:flex-row lg:items-baseline lg:justify-between"
          >
            <span className="text-sm font-medium">{isToday ? "Today" : formatWeekday(date)}</span>
            <span className="font-heading text-xl font-semibold">{Number(date.slice(8))}</span>
          </time>
          {items.length > 0 && (
            <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
              {items.map(({ href, label, detail, isProject }) => (
                <li
                  key={href}
                  className={cn(
                    "relative flex flex-1 flex-col justify-between gap-1.5 rounded-md p-2 text-xs has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    isProject ? "bg-foreground text-background" : "bg-card text-card-foreground",
                  )}
                >
                  <Link
                    href={href}
                    className="text-sm leading-snug font-semibold break-words outline-none after:absolute after:inset-0 hover:underline lg:text-[0.8125rem]"
                  >
                    {label}
                  </Link>
                  <span className="truncate">{detail}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
