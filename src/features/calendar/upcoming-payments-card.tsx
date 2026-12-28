import Link from "next/link";
import { CalendarDays } from "lucide-react";

import type { DatedPayment } from "@/lib/calculations";
import { formatVND } from "@/lib/formatters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDueLabel } from "./due-label";
import { PAYMENT_TYPE_LABELS, UPCOMING_DAYS } from "./labels";

export function UpcomingPaymentsCard({
  payments,
  today,
}: {
  payments: DatedPayment[];
  today: string;
}) {
  const total = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Sắp đến hạn ({UPCOMING_DAYS} ngày)
          </CardTitle>
          <CardDescription>
            Các khoản đến hạn từ hôm nay đến hết {UPCOMING_DAYS} ngày tới.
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
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Không có khoản nào đến hạn trong {UPCOMING_DAYS} ngày tới.
          </p>
        ) : (
          <>
            <p className="text-2xl font-semibold">{formatVND(total)}</p>
            <ul className="mt-3 divide-y text-sm">
              {payments.map((payment) => (
                <li
                  key={payment.key}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-16 shrink-0 font-medium">
                      {formatDueLabel(payment.date, today)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate">{payment.name}</span>
                      <Badge variant="outline" className="mt-0.5 font-normal">
                        {PAYMENT_TYPE_LABELS[payment.sourceType]}
                      </Badge>
                    </span>
                  </div>
                  <span className="shrink-0 font-medium">
                    {formatVND(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
