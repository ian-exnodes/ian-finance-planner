import type {
  FixedCost,
  Income,
  MonthlySummary,
  RecurringIncome,
} from "@/types";
import { calculateDebtRatio } from "./debt-ratio";
import {
  getCreditDueForMonth,
  type CreditTransactionInput,
} from "./credit-cards";
import {
  getTotalInstallmentsForMonth,
  type InstallmentInput,
} from "./installments";

export type IncomeInput = Pick<
  Income,
  "month" | "salary" | "bonus" | "other"
>;
type FixedCostInput = Pick<FixedCost, "amount">;

export type RecurringIncomeInput = Pick<
  RecurringIncome,
  "amount" | "start_month" | "end_month"
>;

export interface MonthIncome {
  amount: number;
  /** true when the amount comes from recurring incomes, not an actual row */
  isProjected: boolean;
}

/** Sum of recurring incomes active in a month (start/end inclusive) */
export function getRecurringIncomeForMonth(
  recurringIncomes: RecurringIncomeInput[],
  month: string
): number {
  return recurringIncomes.reduce(
    (sum, r) =>
      r.start_month <= month && (r.end_month === null || month <= r.end_month)
        ? sum + r.amount
        : sum,
    0
  );
}

/**
 * Income for a month. An actual row always wins (even when it totals 0);
 * a month without one falls back to recurring incomes and is flagged
 * isProjected.
 */
export function getIncomeForMonth(
  incomes: IncomeInput[],
  month: string,
  recurringIncomes: RecurringIncomeInput[] = []
): MonthIncome {
  const actual = incomes.filter((i) => i.month === month);
  if (actual.length > 0) {
    return {
      amount: actual.reduce((sum, i) => sum + i.salary + i.bonus + i.other, 0),
      isProjected: false,
    };
  }
  const projected = getRecurringIncomeForMonth(recurringIncomes, month);
  return { amount: projected, isProjected: projected > 0 };
}

/** Fixed costs recur every month, so the total is month-independent */
export function getTotalFixedCosts(fixedCosts: FixedCostInput[]): number {
  return fixedCosts.reduce((sum, f) => sum + f.amount, 0);
}

/**
 * The dashboard's core numbers for one month.
 * totalDebt = active installment payments + unpaid credit for the statement month.
 */
export function calculateMonthlySummary(input: {
  month: string;
  incomes: IncomeInput[];
  recurringIncomes?: RecurringIncomeInput[];
  fixedCosts: FixedCostInput[];
  installments: InstallmentInput[];
  creditTransactions: CreditTransactionInput[];
}): MonthlySummary {
  const { amount: income, isProjected } = getIncomeForMonth(
    input.incomes,
    input.month,
    input.recurringIncomes
  );
  const fixedCosts = getTotalFixedCosts(input.fixedCosts);
  const installmentPayments = getTotalInstallmentsForMonth(
    input.installments,
    input.month
  );
  const creditPayments = getCreditDueForMonth(
    input.creditTransactions,
    input.month
  );
  const totalDebt = installmentPayments + creditPayments;

  return {
    month: input.month,
    income,
    isProjected,
    fixedCosts,
    installmentPayments,
    creditPayments,
    totalDebt,
    remaining: income - fixedCosts - totalDebt,
    debtRatio: calculateDebtRatio(totalDebt, income),
  };
}
