import type {
  CreditCard,
  CreditTransaction,
  FixedCost,
  Installment,
} from "@/types";
import { addDays, dateInMonth, monthOfDate } from "./dates";
import {
  getInstallmentPaymentForMonth,
  type InstallmentInput,
} from "./installments";
import { monthRange } from "./months";

export type PaymentSourceType = "fixed_cost" | "installment" | "credit_card";

/** One payment owed for one month ("kỳ") */
export interface ScheduledPayment {
  /** Stable id of the period: `${sourceType}:${sourceId}:${month}` */
  key: string;
  sourceType: PaymentSourceType;
  sourceId: string;
  /** The period the payment belongs to, "YYYY-MM" */
  month: string;
  /** Due date "YYYY-MM-DD"; null when the source has no due day */
  date: string | null;
  name: string;
  amount: number;
}

/** A scheduled payment that has a due date */
export type DatedPayment = ScheduledPayment & { date: string };

export type FixedCostPaymentInput = Pick<
  FixedCost,
  "id" | "name" | "amount" | "due_day"
>;
export type InstallmentPaymentInput = InstallmentInput &
  Pick<Installment, "id" | "item_name" | "due_day">;
export type CreditCardPaymentInput = Pick<CreditCard, "id" | "name" | "due_day">;
export type CreditTransactionPaymentInput = Pick<
  CreditTransaction,
  "card_id" | "amount" | "statement_month" | "paid" | "due_date"
>;

export interface PaymentSources {
  fixedCosts: FixedCostPaymentInput[];
  installments: InstallmentPaymentInput[];
  creditCards: CreditCardPaymentInput[];
  creditTransactions: CreditTransactionPaymentInput[];
}

function dueDate(month: string, dueDay: number | null): string | null {
  return dueDay === null ? null : dateInMonth(month, dueDay);
}

function byDateThenName(a: ScheduledPayment, b: ScheduledPayment): number {
  if (a.date !== b.date) {
    if (a.date === null) return 1;
    if (b.date === null) return -1;
    return a.date < b.date ? -1 : 1;
  }
  return a.name.localeCompare(b.name, "vi");
}

/**
 * One period together with the part that the sources themselves already
 * record as paid (card transactions flagged paid). `amount` is the full
 * amount of the period.
 */
export type PaymentPeriod = ScheduledPayment & { settledAmount: number };

/**
 * Every period of one month, paid or not:
 * - every fixed cost,
 * - every installment that is active and within its start→end range,
 * - each card's statement for that month (all of its transactions).
 * A due day of 29–31 falls back to the month's last day. Sources without a
 * due day are returned with date null.
 */
export function getPaymentPeriodsForMonth(
  month: string,
  sources: PaymentSources
): PaymentPeriod[] {
  const periods: PaymentPeriod[] = [];

  for (const cost of sources.fixedCosts) {
    if (cost.amount <= 0) continue;
    periods.push({
      key: `fixed_cost:${cost.id}:${month}`,
      sourceType: "fixed_cost",
      sourceId: cost.id,
      month,
      date: dueDate(month, cost.due_day),
      name: cost.name,
      amount: cost.amount,
      settledAmount: 0,
    });
  }

  for (const installment of sources.installments) {
    const amount = getInstallmentPaymentForMonth(installment, month);
    if (amount <= 0) continue;
    periods.push({
      key: `installment:${installment.id}:${month}`,
      sourceType: "installment",
      sourceId: installment.id,
      month,
      date: dueDate(month, installment.due_day),
      name: installment.item_name,
      amount,
      settledAmount: 0,
    });
  }

  for (const card of sources.creditCards) {
    const statement = sources.creditTransactions.filter(
      (t) => t.card_id === card.id && t.statement_month === month
    );
    const amount = statement.reduce((sum, t) => sum + t.amount, 0);
    if (amount <= 0) continue;
    // A card without a due day falls back to the latest due date entered on
    // the statement's own transactions.
    const transactionDates = statement
      .map((t) => t.due_date)
      .filter((d): d is string => d !== null)
      .sort();
    periods.push({
      key: `credit_card:${card.id}:${month}`,
      sourceType: "credit_card",
      sourceId: card.id,
      month,
      date:
        dueDate(month, card.due_day) ??
        transactionDates[transactionDates.length - 1]?.slice(0, 10) ??
        null,
      name: card.name,
      amount,
      settledAmount: statement
        .filter((t) => t.paid)
        .reduce((sum, t) => sum + t.amount, 0),
    });
  }

  return periods.sort(byDateThenName);
}

/**
 * Everything still owed for one month: fixed costs, installments and the
 * unpaid part of each card statement.
 */
export function getPaymentsForMonth(
  month: string,
  sources: PaymentSources
): ScheduledPayment[] {
  return getPaymentPeriodsForMonth(month, sources)
    .map(({ settledAmount, ...period }) => ({
      ...period,
      amount: period.amount - settledAmount,
    }))
    .filter((payment) => payment.amount > 0);
}

/** Dated payments whose due date falls in [fromDate, toDate], oldest first */
export function getPaymentsBetween(
  fromDate: string,
  toDate: string,
  sources: PaymentSources
): DatedPayment[] {
  if (toDate < fromDate) return [];
  return monthRange(monthOfDate(fromDate), monthOfDate(toDate))
    .flatMap((month) => getPaymentsForMonth(month, sources))
    .filter(
      (p): p is DatedPayment =>
        p.date !== null && p.date >= fromDate && p.date <= toDate
    )
    .sort(byDateThenName);
}

/**
 * Payments due from `from` ("YYYY-MM-DD") through the next `days` days,
 * both ends included: (from "2026-12-28", 7) covers 28/12 → 04/01.
 */
export function getUpcomingPayments(
  from: string,
  days: number,
  sources: PaymentSources
): DatedPayment[] {
  return getPaymentsBetween(from, addDays(from, days), sources);
}
