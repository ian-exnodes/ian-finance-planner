import {
  getIncomeForMonth,
  type IncomeInput,
  type RecurringIncomeInput,
} from "./cashflow";
import {
  getCreditDueForMonth,
  type CreditTransactionInput,
} from "./credit-cards";
import { calculateDebtRatio, getWishlistDecision } from "./debt-ratio";
import { FORECAST_MONTHS } from "./forecast";
import {
  getTotalInstallmentsForMonth,
  type InstallmentInput,
} from "./installments";
import { addMonths } from "./months";
import type { WishlistDecisionLabel } from "@/types";

export interface WishlistItemInput {
  price: number;
  /** Number of monthly payments; 1 = paid in full */
  months: number;
}

export interface WishlistFinanceData {
  incomes: IncomeInput[];
  recurringIncomes?: RecurringIncomeInput[];
  installments: InstallmentInput[];
  creditTransactions: CreditTransactionInput[];
}

export interface WishlistProjection {
  monthlyImpact: number;
  currentRatio: number | null;
  projectedRatio: number | null;
  decision: WishlistDecisionLabel;
}

/** Monthly payment the item would add */
export function getWishlistMonthlyImpact(item: WishlistItemInput): number {
  return Math.round(item.price / Math.max(item.months, 1));
}

/**
 * What-if for buying the item in `month`:
 * (existing debt payments that month + the item's monthly payment) / that month's income.
 * Income comes from the actual row, or the recurring-income forecast.
 */
export function projectWishlistPurchase(
  item: WishlistItemInput,
  month: string,
  data: WishlistFinanceData
): WishlistProjection {
  const monthlyImpact = getWishlistMonthlyImpact(item);
  const { amount: income } = getIncomeForMonth(
    data.incomes,
    month,
    data.recurringIncomes
  );
  const existingDebt =
    getTotalInstallmentsForMonth(data.installments, month) +
    getCreditDueForMonth(data.creditTransactions, month);

  const currentRatio = calculateDebtRatio(existingDebt, income);
  const projectedRatio = calculateDebtRatio(existingDebt + monthlyImpact, income);

  return {
    monthlyImpact,
    currentRatio,
    projectedRatio,
    decision: getWishlistDecision(projectedRatio),
  };
}

/**
 * First month, from `fromMonth` through the next `horizon` months, in which
 * buying the item is rated "Có thể mua"; null when there is none.
 */
export function findEarliestSafePurchaseMonth(
  item: WishlistItemInput,
  data: WishlistFinanceData,
  fromMonth: string,
  horizon: number = FORECAST_MONTHS
): string | null {
  for (let offset = 0; offset <= horizon; offset++) {
    const month = addMonths(fromMonth, offset);
    if (projectWishlistPurchase(item, month, data).decision === "Có thể mua") {
      return month;
    }
  }
  return null;
}
