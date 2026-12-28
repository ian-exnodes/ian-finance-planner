import {
  addMonths,
  calculateMonthlySummary,
  calculateSafeToSpend,
  FORECAST_MONTHS,
  getCreditDueForMonth,
  getInstallmentPaymentForMonth,
  getUpcomingRiskMonths,
  monthRange,
  type RiskMonth,
  type SafeToSpend,
} from "@/lib/calculations";
import { todayDateKey } from "@/lib/calculations/dates";
import type { InstallmentType, MonthlySummary } from "@/types";
import { getIncomes } from "@/features/income/repository";
import { getRecurringIncomes } from "@/features/recurring-income/repository";
import { getFixedCosts } from "@/features/fixed-costs/repository";
import { getInstallments } from "@/features/installments/repository";
import { getCreditTransactions } from "@/features/credit-cards/repository";
import { INSTALLMENT_TYPE_LABELS } from "@/features/installments/labels";

export interface DashboardData {
  selectedMonth: string;
  months: string[];
  summaries: MonthlySummary[];
  selected: MonthlySummary;
  breakdown: { label: string; amount: number }[];
  /** Risky months among the 12 after the selected month */
  riskMonths: RiskMonth[];
  /** false when none of those 12 months has any income to forecast from */
  hasForecastIncome: boolean;
  /** "Có thể tiêu" for the selected month */
  safeToSpend: SafeToSpend;
  hasAnyData: boolean;
}

/** Chart window: 2 months back, 12 months ahead of the selected month. */
export async function getDashboardData(
  selectedMonth: string,
  today: string = todayDateKey()
): Promise<DashboardData> {
  const [
    incomes,
    recurringIncomes,
    fixedCosts,
    installments,
    creditTransactions,
  ] = await Promise.all([
    getIncomes(),
    getRecurringIncomes(),
    getFixedCosts(),
    getInstallments(),
    getCreditTransactions(),
  ]);

  const months = monthRange(
    addMonths(selectedMonth, -2),
    addMonths(selectedMonth, FORECAST_MONTHS)
  );
  const summaries = months.map((month) =>
    calculateMonthlySummary({
      month,
      incomes,
      recurringIncomes,
      fixedCosts,
      installments,
      creditTransactions,
    })
  );
  const selected =
    summaries.find((s) => s.month === selectedMonth) ?? summaries[0];

  const breakdown: { label: string; amount: number }[] = [];
  for (const type of Object.keys(
    INSTALLMENT_TYPE_LABELS
  ) as InstallmentType[]) {
    const amount = installments
      .filter((i) => i.type === type)
      .reduce(
        (sum, i) => sum + getInstallmentPaymentForMonth(i, selectedMonth),
        0
      );
    if (amount > 0) {
      breakdown.push({
        label: `Trả góp — ${INSTALLMENT_TYPE_LABELS[type]}`,
        amount,
      });
    }
  }
  const creditDue = getCreditDueForMonth(creditTransactions, selectedMonth);
  if (creditDue > 0) {
    breakdown.push({ label: "Sao kê thẻ tín dụng", amount: creditDue });
  }
  breakdown.sort((a, b) => b.amount - a.amount);

  return {
    selectedMonth,
    months,
    summaries,
    selected,
    breakdown,
    riskMonths: getUpcomingRiskMonths(summaries, selectedMonth),
    hasForecastIncome: summaries.some(
      (s) => s.month > selectedMonth && s.income > 0
    ),
    safeToSpend: calculateSafeToSpend({
      month: selectedMonth,
      today,
      income: selected.income,
      fixedCosts: selected.fixedCosts,
      totalDebt: selected.totalDebt,
      creditTransactions,
    }),
    hasAnyData:
      incomes.length > 0 ||
      recurringIncomes.length > 0 ||
      fixedCosts.length > 0 ||
      installments.length > 0 ||
      creditTransactions.length > 0,
  };
}
