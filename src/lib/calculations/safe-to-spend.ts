import type { CreditTransaction } from "@/types";
import { dayOfDate, daysInMonth, monthOfDate } from "./dates";

export type CardSpendingInput = Pick<
  CreditTransaction,
  "date" | "amount" | "statement_month" | "paid"
>;

export interface SafeToSpend {
  /** income − fixed costs − debt due − card spending made in the month */
  amount: number;
  /** Card spending dated in the month that the month's debt does not already include */
  cardSpending: number;
  /** Days left in the month counting today; 0 once the month is over */
  daysLeft: number;
  /** amount spread over the days left; null when nothing is left or the month is over */
  perDay: number | null;
  /** true when the month is already overspent */
  isOver: boolean;
}

/**
 * Card purchases dated in `month`. An unpaid purchase billed to the same
 * month's statement is skipped: it is already part of that month's debt
 * (see getCreditDueForMonth), so counting it here would subtract it twice.
 */
export function getCardSpendingForMonth(
  transactions: CardSpendingInput[],
  month: string
): number {
  return transactions.reduce((sum, t) => {
    if (monthOfDate(t.date) !== month) return sum;
    if (t.statement_month === month && !t.paid) return sum;
    return sum + t.amount;
  }, 0);
}

/**
 * Days left in `month` as seen from `today` ("YYYY-MM-DD"), counting today.
 * A future month has all its days left; a past month has none.
 */
export function getDaysLeftInMonth(month: string, today: string): number {
  const currentMonth = monthOfDate(today);
  if (month < currentMonth) return 0;
  if (month > currentMonth) return daysInMonth(month);
  return daysInMonth(month) - dayOfDate(today) + 1;
}

/** "Có thể tiêu": what is left to spend this month, in total and per day */
export function calculateSafeToSpend(input: {
  month: string;
  today: string;
  income: number;
  fixedCosts: number;
  totalDebt: number;
  creditTransactions: CardSpendingInput[];
}): SafeToSpend {
  const cardSpending = getCardSpendingForMonth(
    input.creditTransactions,
    input.month
  );
  const amount =
    input.income - input.fixedCosts - input.totalDebt - cardSpending;
  const daysLeft = getDaysLeftInMonth(input.month, input.today);

  return {
    amount,
    cardSpending,
    daysLeft,
    perDay: amount > 0 && daysLeft > 0 ? Math.floor(amount / daysLeft) : null,
    isOver: amount < 0,
  };
}
