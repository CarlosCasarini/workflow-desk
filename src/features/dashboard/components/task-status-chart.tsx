"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const config = { count: { label: "Tasks", color: "var(--chart-1)" } } satisfies ChartConfig;

type TaskStatusChartProps = { data: { label: string; count: number }[] };

/** The same numbers are in a table for screen readers; the drawing is hidden from them. */
export function TaskStatusChart({ data }: TaskStatusChartProps) {
  return (
    <>
      <div aria-hidden="true">
        <ChartContainer config={config} className="aspect-auto h-44 w-full">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 0, right: 40 }}
            accessibilityLayer={false}
          >
            <XAxis type="number" dataKey="count" hide />
            <YAxis
              type="category"
              dataKey="label"
              axisLine={false}
              tickLine={false}
              width={96}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              barSize={24}
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              <LabelList dataKey="count" position="right" className="fill-foreground" />
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>
      <table className="sr-only">
        <caption>Tasks by status</caption>
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Tasks</th>
          </tr>
        </thead>
        <tbody>
          {data.map(({ label, count }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
