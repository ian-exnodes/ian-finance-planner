import type { PaymentSourceType } from "@/lib/calculations";

export const PAYMENT_TYPE_LABELS: Record<PaymentSourceType, string> = {
  fixed_cost: "Chi phí cố định",
  installment: "Trả góp",
  credit_card: "Thẻ tín dụng",
};

/** How many days ahead the dashboard's "Sắp đến hạn" tile looks */
export const UPCOMING_DAYS = 7;

/** How many months the exported calendar file covers, starting this month */
export const CALENDAR_EXPORT_MONTHS = 12;

/** How far back the dashboard looks for unpaid periods that are past due */
export const OVERDUE_LOOKBACK_DAYS = 30;
