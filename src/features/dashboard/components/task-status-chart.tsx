type TaskStatusChartProps = { data: { label: string; count: number; color: string }[] };

/** One bar split by status. The numbers are in the list, so the bar is only a drawing. */
export function TaskStatusChart({ data }: TaskStatusChartProps) {
  return (
    <div className="grid gap-3">
      <div aria-hidden="true" className="flex h-10 gap-0.5 overflow-hidden rounded-sm">
        {data.map(
          ({ label, count, color }) =>
            count > 0 && (
              <div key={label} title={`${label}: ${count}`} style={{ flexGrow: count, background: color }} />
            ),
        )}
      </div>
      <ul className="grid grid-cols-3 gap-4">
        {data.map(({ label, count, color }) => (
          <li key={label} className="grid gap-0.5">
            <span className="font-heading text-2xl leading-none font-semibold">
              {count.toLocaleString("en-US")}
            </span>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-xs"
                style={{ background: color }}
              />
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
