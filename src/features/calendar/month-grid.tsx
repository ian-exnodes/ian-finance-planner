import type { DatedPaymentStatus } from "@/lib/calculations";
import { dateInMonth, daysInMonth } from "@/lib/calculations/dates";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** 0 = Monday … 6 = Sunday for the first day of the month */
function firstWeekdayOffset(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
}

/** Month view, Monday first. Shown from the md breakpoint up. */
export function MonthGrid({
  month,
  payments,
  today,
}: {
  month: string;
  payments: DatedPaymentStatus[];
  today: string;
}) {
  const offset = firstWeekdayOffset(month);
  const days = daysInMonth(month);
  const cells: (number | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const byDate = new Map<string, DatedPaymentStatus[]>();
  for (const payment of payments) {
    byDate.set(payment.date, [...(byDate.get(payment.date) ?? []), payment]);
  }

  return (
    <div className="overflow-hidden rounded-md border">
      <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <div key={day} className="px-2 py-1.5">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((day, index) => {
          const date = day === null ? null : dateInMonth(month, day);
          const dayPayments = date ? (byDate.get(date) ?? []) : [];
          const isToday = date === today;
          return (
            <div
              key={index}
              className={cn(
                "min-h-24 border-b border-r p-1.5 text-xs [&:nth-child(7n)]:border-r-0",
                day === null && "bg-muted/30"
              )}
            >
              {day !== null && (
                <>
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full font-medium",
                      isToday && "bg-primary text-primary-foreground"
                    )}
                    aria-label={isToday ? `Hôm nay, ngày ${day}` : undefined}
                  >
                    {day}
                  </span>
                  <ul className="mt-1 space-y-1">
                    {dayPayments.map((payment) => (
                      <li
                        key={payment.key}
                        className={cn(
                          "rounded bg-muted px-1.5 py-1",
                          payment.isOverdue &&
                            "bg-destructive/10 text-destructive",
                          payment.isPaid && "opacity-60"
                        )}
                        title={`${payment.name} — ${formatVND(payment.amount)}${
                          payment.isPaid
                            ? " (đã trả)"
                            : payment.isOverdue
                              ? " (quá hạn)"
                              : ""
                        }`}
                      >
                        <span
                          className={cn(
                            "block truncate font-medium",
                            payment.isPaid && "line-through"
                          )}
                        >
                          {payment.name}
                        </span>
                        <span
                          className={cn(
                            "block truncate",
                            !payment.isOverdue && "text-muted-foreground"
                          )}
                        >
                          {payment.isPaid
                            ? "Đã trả"
                            : formatVND(payment.remainingAmount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
