import type { ReactNode } from "react";

import type { PaymentStatus } from "@/lib/calculations";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { PAYMENT_TYPE_LABELS } from "@/features/calendar/labels";
import { PaidCheckbox } from "./paid-checkbox";

/** One period in a list: tick box, due date, name and what is left to pay */
export function PaymentRow({
  payment,
  dateLabel,
  dateClassName = "w-16",
}: {
  payment: PaymentStatus;
  dateLabel: ReactNode;
  dateClassName?: string;
}) {
  const isPartlyPaid = !payment.isPaid && payment.paidAmount > 0;

  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <div className="flex min-w-0 items-center gap-2 md:gap-3">
        <PaidCheckbox
          sourceType={payment.sourceType}
          sourceId={payment.sourceId}
          month={payment.month}
          paid={payment.isPaid}
          name={payment.name}
          className="shrink-0"
        />
        <span
          className={cn(
            "shrink-0 font-medium",
            dateClassName,
            payment.isOverdue && "text-destructive",
            payment.isPaid && "text-muted-foreground"
          )}
        >
          {dateLabel}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              "block truncate",
              payment.isPaid && "text-muted-foreground line-through"
            )}
          >
            {payment.name}
          </span>
          <span className="mt-0.5 flex flex-wrap gap-1">
            <Badge variant="outline" className="font-normal">
              {PAYMENT_TYPE_LABELS[payment.sourceType]}
            </Badge>
            {payment.isOverdue && <Badge variant="destructive">Quá hạn</Badge>}
            {payment.isPaid && <Badge variant="secondary">Đã trả</Badge>}
          </span>
        </span>
      </div>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            "block font-medium tabular-nums",
            payment.isOverdue && "text-destructive",
            payment.isPaid && "text-muted-foreground"
          )}
        >
          {formatVND(payment.isPaid ? payment.amount : payment.remainingAmount)}
        </span>
        {isPartlyPaid && (
          <span className="block text-xs text-muted-foreground">
            đã trả {formatVND(payment.paidAmount)}
          </span>
        )}
      </span>
    </li>
  );
}
