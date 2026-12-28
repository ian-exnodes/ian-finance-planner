import { describe, expect, it } from "vitest";
import type { MonthlySummary } from "@/types";
import { calculateMonthlySummary } from "./cashflow";
import { getUpcomingRiskMonths } from "./forecast";
import { addMonths, monthRange } from "./months";

function summary(
  month: string,
  income: number,
  fixedCosts: number,
  totalDebt: number
): MonthlySummary {
  return {
    month,
    income,
    isProjected: true,
    fixedCosts,
    installmentPayments: totalDebt,
    creditPayments: 0,
    totalDebt,
    remaining: income - fixedCosts - totalDebt,
    debtRatio: income > 0 ? totalDebt / income : null,
  };
}

describe("getUpcomingRiskMonths", () => {
  it("flags negative remaining and a ratio of 35% or more", () => {
    const summaries = [
      summary("2027-01", 20_000_000, 5_000_000, 2_000_000), // fine
      summary("2027-02", 20_000_000, 5_000_000, 7_000_000), // exactly 35%
      summary("2027-03", 20_000_000, 19_000_000, 2_000_000), // negative
      summary("2027-04", 20_000_000, 12_000_000, 9_000_000), // both
      summary("2027-05", 20_000_000, 5_000_000, 6_999_999), // just under 35%
    ];
    const risks = getUpcomingRiskMonths(summaries, "2026-12");
    expect(risks.map((r) => [r.month, r.reasons])).toEqual([
      ["2027-02", ["high_debt_ratio"]],
      ["2027-03", ["negative_remaining"]],
      ["2027-04", ["negative_remaining", "high_debt_ratio"]],
    ]);
  });

  it("only looks at the months after fromMonth, up to the horizon", () => {
    const bad = (m: string) => summary(m, 10_000_000, 0, 9_000_000);
    const summaries = monthRange("2026-10", "2028-03").map(bad);
    const risks = getUpcomingRiskMonths(summaries, "2026-12");
    expect(risks).toHaveLength(12);
    expect(risks[0].month).toBe("2027-01");
    expect(risks[11].month).toBe("2027-12");
    expect(getUpcomingRiskMonths(summaries, "2026-12", 3)).toHaveLength(3);
  });

  it("treats a month with no income but real costs as risky, an empty month as fine", () => {
    const summaries = [
      summary("2027-01", 0, 5_000_000, 0),
      summary("2027-02", 0, 0, 0),
    ];
    expect(getUpcomingRiskMonths(summaries, "2026-12").map((r) => r.month)).toEqual([
      "2027-01",
    ]);
  });
});

describe("12-month forecast from recurring income", () => {
  const current = "2026-12";
  const input = {
    incomes: [{ month: current, salary: 28_000_000, bonus: 0, other: 0 }],
    recurringIncomes: [
      { amount: 28_000_000, start_month: "2026-10", end_month: "2027-08" },
    ],
    fixedCosts: [{ amount: 6_600_000 }],
    installments: [
      {
        total_amount: 120_000_000,
        months: 12,
        monthly_payment: null,
        start_month: "2027-04",
        status: "active" as const,
      },
    ],
    creditTransactions: [],
  };
  const months = monthRange(current, addMonths(current, 12));
  const summaries = months.map((month) =>
    calculateMonthlySummary({ ...input, month })
  );

  it("has income and a debt ratio for every future month covered by recurring income", () => {
    const covered = summaries.filter(
      (s) => s.month > current && s.month <= "2027-08"
    );
    expect(covered).toHaveLength(8);
    for (const s of covered) {
      expect(s.income).toBe(28_000_000);
      expect(s.isProjected).toBe(true);
      expect(s.debtRatio).not.toBeNull();
    }
    expect(summaries[0].isProjected).toBe(false);
  });

  it("reports the risky months of the next 12", () => {
    const risks = getUpcomingRiskMonths(summaries, current);
    // 04–08/2027: 10tr/28tr ≈ 35.7% → ratio risk; 09–12/2027: recurring income
    // ended, no income at all → negative remaining.
    expect(risks.map((r) => r.month)).toEqual(monthRange("2027-04", "2027-12"));
    expect(risks[0].reasons).toEqual(["high_debt_ratio"]);
    expect(risks[5].reasons).toEqual(["negative_remaining"]);
  });
});
