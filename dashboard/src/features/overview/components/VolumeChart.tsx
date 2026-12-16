"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDayLabel, formatPaise, formatPaiseCompact, plural } from "@/lib/format";
import type { DailyVolume } from "../types";

type TooltipProps = {
  active?: boolean;
  payload?: { payload: DailyVolume }[];
};

function VolumeTooltip({ active, payload }: TooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 shadow-pop">
      <p className="text-xs text-fg-muted">{formatDayLabel(point.date)}</p>
      <p className="mt-0.5 text-sm font-semibold tabular">{formatPaise(point.volumePaise)}</p>
      <p className="text-xs text-fg-muted">{plural(point.capturedCount, "payment")}</p>
    </div>
  );
}

export function VolumeChart({ data }: { data: DailyVolume[] }) {
  const lastIndex = data.length - 1;
  return (
    <div className="h-64 w-full" role="img" aria-label="Daily collections">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke="var(--gp-line)" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDayLabel}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--gp-fg-muted)", fontSize: 11 }}
            minTickGap={16}
            tickMargin={8}
          />
          <YAxis
            tickFormatter={(value: number) => formatPaiseCompact(value)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--gp-fg-muted)", fontSize: 11 }}
            width={56}
          />
          <Tooltip content={<VolumeTooltip />} cursor={{ fill: "var(--gp-surface-2)" }} />
          <Bar dataKey="volumePaise" radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={400}>
            {data.map((point, index) => (
              <Cell key={point.date} fill={index === lastIndex ? "var(--gp-accent)" : "var(--gp-chart)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
