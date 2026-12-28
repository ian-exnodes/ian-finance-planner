import { addDays, monthOfDate } from "./dates";
import { monthRange } from "./months";
import {
  getPaymentPeriodsForMonth,
  type PaymentSources,
  type PaymentSourceType,
  type ScheduledPayment,
} from "./upcoming-payments";

/** A row of the `payments` table: one period marked as paid */
export interface PaymentRecordInput {
  source_type: string;
  source_id: string;
  month: string;
  amount: number;
}

/**
 * One period ("kỳ") with its paid state.
 * - Fixed costs and installments are paid when a payment record exists for
 *   the period; `amount` is then the amount that was recorded.
 * - A card statement is paid when all of its transactions are flagged paid;
 *   it can also be partly paid.
 */
export interface PaymentStatus extends ScheduledPayment {
  paidAmount: number;
  remainingAmount: number;
  isPaid: boolean;
  /** Not fully paid and the due date is before today */
  isOverdue: boolean;
}

export type DatedPaymentStatus = PaymentStatus & { date: string };

export interface PaymentSplit {
  total: number;
  paid: number;
  remaining: number;
  /** Part of `remaining` that is past its due date */
  overdue: number;
  overdueCount: number;
}

export function paymentKey(
  sourceType: PaymentSourceType | string,
  sourceId: string,
  month: string
): string {
  return `${sourceType}:${sourceId}:${month}`;
}

function hasDate(status: PaymentStatus): status is DatedPaymentStatus {
  return status.date !== null;
}

/** Every period of the month with what is paid, what is left and what is late */
export function getPaymentStatusesForMonth(
  month: string,
  sources: PaymentSources,
  records: PaymentRecordInput[],
  today: string
): PaymentStatus[] {
  const recorded = new Map(
    records.map((r) => [paymentKey(r.source_type, r.source_id, r.month), r])
  );

  return getPaymentPeriodsForMonth(month, sources).map(
    ({ settledAmount, ...period }) => {
      let amount = period.amount;
      let paidAmount = settledAmount;
      if (period.sourceType !== "credit_card") {
        const record = recorded.get(period.key);
        amount = record ? record.amount : period.amount;
        paidAmount = record ? record.amount : 0;
      }
      const remainingAmount = Math.max(0, amount - paidAmount);
      const isPaid = remainingAmount === 0;
      return {
        ...period,
        amount,
        paidAmount,
        remainingAmount,
        isPaid,
        isOverdue: !isPaid && period.date !== null && period.date < today,
      };
    }
  );
}

/** Dated periods whose due date falls in [fromDate, toDate], oldest first */
export function getPaymentStatusesBetween(
  fromDate: string,
  toDate: string,
  sources: PaymentSources,
  records: PaymentRecordInput[],
  today: string
): DatedPaymentStatus[] {
  if (toDate < fromDate) return [];
  return monthRange(monthOfDate(fromDate), monthOfDate(toDate))
    .flatMap((month) =>
      getPaymentStatusesForMonth(month, sources, records, today)
    )
    .filter(hasDate)
    .filter((p) => p.date >= fromDate && p.date <= toDate)
    .sort((a, b) =>
      a.date === b.date
        ? a.name.localeCompare(b.name, "vi")
        : a.date < b.date
          ? -1
          : 1
    );
}

/**
 * Periods due from `today` through the next `days` days, both ends included,
 * paid ones too (so a tick can be undone).
 */
export function getUpcomingPaymentStatuses(
  today: string,
  days: number,
  sources: PaymentSources,
  records: PaymentRecordInput[]
): DatedPaymentStatus[] {
  return getPaymentStatusesBetween(
    today,
    addDays(today, days),
    sources,
    records,
    today
  );
}

/**
 * Periods that were due in the `lookbackDays` days before `today` and are
 * still not fully paid, oldest first.
 */
export function getOverduePayments(
  today: string,
  lookbackDays: number,
  sources: PaymentSources,
  records: PaymentRecordInput[]
): DatedPaymentStatus[] {
  if (lookbackDays <= 0) return [];
  return getPaymentStatusesBetween(
    addDays(today, -lookbackDays),
    addDays(today, -1),
    sources,
    records,
    today
  ).filter((p) => p.isOverdue);
}

/** Total of a set of periods split into paid / remaining / overdue */
export function splitPayments(statuses: PaymentStatus[]): PaymentSplit {
  const split: PaymentSplit = {
    total: 0,
    paid: 0,
    remaining: 0,
    overdue: 0,
    overdueCount: 0,
  };
  for (const status of statuses) {
    split.total += status.amount;
    split.paid += status.paidAmount;
    split.remaining += status.remainingAmount;
    if (status.isOverdue) {
      split.overdue += status.remainingAmount;
      split.overdueCount += 1;
    }
  }
  return split;
}

/** Installments and card statements — what the dashboard calls "Cần trả" */
export function isDebtPayment(payment: ScheduledPayment): boolean {
  return payment.sourceType !== "fixed_cost";
}
