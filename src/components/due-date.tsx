import { Badge } from "@/components/ui/badge";
import { formatDate, todayUtc } from "@/lib/dates";

/** `isOpen`: finished or cancelled work is never overdue. */
export function DueDate({ date, isOpen }: { date: string | null; isOpen: boolean }) {
  if (!date) return "—";
  return (
    <span className="inline-flex items-center gap-2">
      {formatDate(date)}
      {isOpen && date < todayUtc() && <Badge variant="destructive">Overdue</Badge>}
    </span>
  );
}
