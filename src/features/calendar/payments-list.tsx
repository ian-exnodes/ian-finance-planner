import type { ScheduledPayment } from "@/lib/calculations";
import { formatDateVi, formatVND } from "@/lib/formatters";
import { Badge } from "@/components/ui/badge";
import { PAYMENT_TYPE_LABELS } from "./labels";

/** All payments of a month in due-date order; undated ones come last */
export function PaymentsList({ payments }: { payments: ScheduledPayment[] }) {
  return (
    <ul className="divide-y text-sm">
      {payments.map((payment) => (
        <li
          key={payment.key}
          className="flex items-center justify-between gap-3 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="w-24 shrink-0 font-medium">
              {payment.date ? (
                formatDateVi(payment.date)
              ) : (
                <span className="font-normal text-muted-foreground">
                  Chưa đặt ngày
                </span>
              )}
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
  );
}
