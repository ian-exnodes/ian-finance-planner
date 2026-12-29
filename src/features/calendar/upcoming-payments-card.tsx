import Link from "next/link";
import { CalendarDays, TriangleAlert } from "lucide-react";

import { splitPayments, type DatedPaymentStatus } from "@/lib/calculations";
import { formatVND } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PaymentRow } from "@/features/payments/payment-row";
import { formatDueLabel } from "./due-label";
import { UPCOMING_DAYS } from "./labels";

export function UpcomingPaymentsCard({
  payments,
  overdue = [],
  today,
}: {
  /** Periods due from today through the next UPCOMING_DAYS days */
  payments: DatedPaymentStatus[];
  /** Unpaid periods that were due before today */
  overdue?: DatedPaymentStatus[];
  today: string;
}) {
  const rows = [...overdue, ...payments];
  const split = splitPayments(rows);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Sắp đến hạn ({UPCOMING_DAYS} ngày)
          </CardTitle>
          <CardDescription>
            Các khoản đến hạn từ hôm nay đến hết {UPCOMING_DAYS} ngày tới. Tích
            vào ô để đánh dấu đã trả.
          </CardDescription>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href="/calendar">
            <CalendarDays className="mr-2 h-4 w-4" />
            Xem lịch
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Không có khoản nào đến hạn trong {UPCOMING_DAYS} ngày tới.
          </p>
        ) : (
          <>
            <p className="text-2xl font-semibold">
              {formatVND(split.remaining)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Còn phải trả
              {split.paid > 0 ? ` · đã trả ${formatVND(split.paid)}` : ""}
            </p>
            {split.overdueCount > 0 && (
              <p className="mt-1 flex items-center gap-1 text-sm font-medium text-destructive">
                <TriangleAlert className="h-4 w-4" />
                Quá hạn {split.overdueCount} khoản ·{" "}
                {formatVND(split.overdue)}
              </p>
            )}
            <ul className="mt-3 divide-y text-sm">
              {rows.map((payment) => (
                <PaymentRow
                  key={payment.key}
                  payment={payment}
                  dateLabel={formatDueLabel(payment.date, today)}
                />
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
