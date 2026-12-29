"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  PAYOFF_STRATEGIES,
  addMonths,
  type PayoffResult,
  type PayoffStrategy,
} from "@/lib/calculations";
import { formatMonthVi, formatVND } from "@/lib/formatters";
import { STRATEGY_LABELS } from "./labels";

const GRID = "var(--viz-grid)";
const MUTED = "var(--viz-muted)";

const COLORS: Record<PayoffStrategy, string> = {
  minimum: MUTED,
  snowball: "var(--viz-series-1)",
  avalanche: "var(--viz-series-2)",
};

// Shown when no strategy ever reaches zero, so the chart still has a window
const FALLBACK_MONTHS = 60;

const AXIS_PROPS = {
  axisLine: false as const,
  tickLine: false as const,
  tick: { fill: MUTED, fontSize: 12 },
};

function compactVND(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${+(abs / 1e9).toFixed(1)} tỷ`;
  if (abs >= 1e6) return `${+(abs / 1e6).toFixed(1)}tr`;
  if (abs >= 1e3) return `${Math.round(abs / 1e3)}k`;
  return `${value}`;
}

function shortMonth(month: string): string {
  const [y, m] = month.split("-");
  return `${m}/${y.slice(2)}`;
}

/** Total balance at the start of each month, one line per strategy */
export function BalanceChart({
  results,
  currentMonth,
}: {
  results: PayoffResult[];
  currentMonth: string;
}) {
  const finished = results.filter((r) => r.paidOff).map((r) => r.months);
  const length = finished.length > 0 ? Math.max(...finished) : FALLBACK_MONTHS;

  const data = Array.from({ length: length + 1 }, (_, i) => {
    const row: Record<string, string | number> = {
      month: addMonths(currentMonth, i),
    };
    for (const result of results) {
      const balance = result.balances[i] ?? (result.paidOff ? 0 : undefined);
      if (balance !== undefined) row[result.strategy] = balance;
    }
    return row;
  });

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {PAYOFF_STRATEGIES.map((strategy) => (
          <span key={strategy} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: COLORS[strategy] }}
            />
            {STRATEGY_LABELS[strategy].name}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="month"
            tickFormatter={shortMonth}
            minTickGap={24}
            {...AXIS_PROPS}
          />
          <YAxis tickFormatter={compactVND} width={52} {...AXIS_PROPS} />
          <Tooltip
            cursor={{ stroke: GRID }}
            content={({ active, label, payload }) =>
              active ? (
                <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-md">
                  <p className="mb-1 font-medium">
                    Dư nợ đầu {formatMonthVi(label as string).toLowerCase()}
                  </p>
                  {(payload ?? []).map((p) => {
                    const strategy = p.dataKey as PayoffStrategy;
                    return (
                      <p key={strategy} className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: COLORS[strategy] }}
                        />
                        <span className="text-muted-foreground">
                          {STRATEGY_LABELS[strategy].name}
                        </span>
                        <span className="ml-auto pl-3 font-medium tabular-nums">
                          {formatVND(p.value as number)}
                        </span>
                      </p>
                    );
                  })}
                </div>
              ) : null
            }
          />
          <Line
            type="linear"
            dataKey="minimum"
            stroke={COLORS.minimum}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="linear"
            dataKey="snowball"
            stroke={COLORS.snowball}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="linear"
            dataKey="avalanche"
            stroke={COLORS.avalanche}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
