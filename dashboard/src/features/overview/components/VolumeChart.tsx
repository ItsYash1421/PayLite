"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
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
    <div className="rounded-2xl border border-line bg-surface px-4 py-3 shadow-pop">
      <p className="text-xs font-semibold text-fg-muted">{formatDayLabel(point.date)}</p>
      <p className="mt-1 font-display text-lg font-bold tabular">{formatPaise(point.volumePaise)}</p>
      <p className="text-xs text-fg-muted">{plural(point.capturedCount, "payment")}</p>
    </div>
  );
}

export function VolumeChart({ data }: { data: DailyVolume[] }) {
  return (
    <div className="h-72 w-full" role="img" aria-label="Daily payment volume">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--gp-accent)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--gp-accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--gp-line)" strokeDasharray="4 6" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDayLabel}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--gp-fg-muted)", fontSize: 12 }}
            minTickGap={24}
            tickMargin={10}
          />
          <YAxis
            tickFormatter={(value: number) => formatPaiseCompact(value)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--gp-fg-muted)", fontSize: 12 }}
            width={64}
          />
          <Tooltip content={<VolumeTooltip />} cursor={{ stroke: "var(--gp-accent)", strokeOpacity: 0.3 }} />
          <Area
            type="monotone"
            dataKey="volumePaise"
            stroke="var(--gp-accent)"
            strokeWidth={2.5}
            fill="url(#volumeFill)"
            activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--gp-surface)", fill: "var(--gp-accent)" }}
            animationDuration={600}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
