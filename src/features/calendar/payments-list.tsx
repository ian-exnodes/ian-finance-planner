import type { PaymentStatus } from "@/lib/calculations";
import { formatDateVi } from "@/lib/formatters";
import { PaymentRow } from "@/features/payments/payment-row";

/** All periods of a month in due-date order; undated ones come last */
export function PaymentsList({ payments }: { payments: PaymentStatus[] }) {
  return (
    <ul className="divide-y text-sm">
      {payments.map((payment) => (
        <PaymentRow
          key={payment.key}
          payment={payment}
          dateClassName="w-24"
          dateLabel={
            payment.date ? (
              formatDateVi(payment.date)
            ) : (
              <span className="font-normal text-muted-foreground">
                Chưa đặt ngày
              </span>
            )
          }
        />
      ))}
    </ul>
  );
}
