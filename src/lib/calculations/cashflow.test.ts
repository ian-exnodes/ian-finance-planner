import { describe, expect, it } from "vitest";
import {
  calculateMonthlySummary,
  getIncomeForMonth,
  getRecurringIncomeForMonth,
} from "./cashflow";

const incomes = [
  { month: "2026-11", salary: 28_000_000, bonus: 2_000_000, other: 0 },
  { month: "2026-12", salary: 28_000_000, bonus: 0, other: 1_500_000 },
];
const salary = { amount: 28_000_000, start_month: "2026-10", end_month: null };

describe("getIncomeForMonth", () => {
  it("sums the actual row and is not projected", () => {
    expect(getIncomeForMonth(incomes, "2026-12", [salary])).toEqual({
      amount: 29_500_000,
      isProjected: false,
    });
  });

  it("falls back to recurring incomes for a month without an actual row", () => {
    expect(getIncomeForMonth(incomes, "2027-03", [salary])).toEqual({
      amount: 28_000_000,
      isProjected: true,
    });
  });

  it("returns 0 and not projected when there is nothing to project from", () => {
    expect(getIncomeForMonth(incomes, "2027-03")).toEqual({
      amount: 0,
      isProjected: false,
    });
    expect(getIncomeForMonth([], "2027-03", [])).toEqual({
      amount: 0,
      isProjected: false,
    });
  });

  it("keeps an actual row of 0 instead of projecting over it", () => {
    const unpaidLeave = [{ month: "2027-02", salary: 0, bonus: 0, other: 0 }];
    expect(getIncomeForMonth(unpaidLeave, "2027-02", [salary])).toEqual({
      amount: 0,
      isProjected: false,
    });
  });

  it("adds up several actual rows of the same month", () => {
    const twoRows = [
      { month: "2027-01", salary: 10, bonus: 1, other: 0 },
      { month: "2027-01", salary: 5, bonus: 0, other: 2 },
    ];
    expect(getIncomeForMonth(twoRows, "2027-01").amount).toBe(18);
  });
});

describe("getRecurringIncomeForMonth", () => {
  const items = [
    { amount: 20_000_000, start_month: "2027-01", end_month: "2027-06" },
    { amount: 3_000_000, start_month: "2027-03", end_month: null },
  ];

  it("includes start and end months, excludes months outside the range", () => {
    expect(getRecurringIncomeForMonth(items, "2026-12")).toBe(0);
    expect(getRecurringIncomeForMonth(items, "2027-01")).toBe(20_000_000);
    expect(getRecurringIncomeForMonth(items, "2027-03")).toBe(23_000_000);
    expect(getRecurringIncomeForMonth(items, "2027-06")).toBe(23_000_000);
    expect(getRecurringIncomeForMonth(items, "2027-07")).toBe(3_000_000);
  });
});

describe("calculateMonthlySummary with recurring income", () => {
  const base = {
    incomes,
    fixedCosts: [{ amount: 6_600_000 }],
    installments: [
      {
        total_amount: 15_000_000,
        months: 12,
        monthly_payment: null,
        start_month: "2026-09",
        status: "active" as const,
      },
    ],
    creditTransactions: [],
  };

  it("leaves the ratio empty for a future month without any income source", () => {
    const s = calculateMonthlySummary({ ...base, month: "2027-03" });
    expect(s.income).toBe(0);
    expect(s.debtRatio).toBeNull();
    expect(s.isProjected).toBe(false);
  });

  it("fills future months from recurring income so the ratio is no longer empty", () => {
    const s = calculateMonthlySummary({
      ...base,
      month: "2027-03",
      recurringIncomes: [salary],
    });
    expect(s.income).toBe(28_000_000);
    expect(s.isProjected).toBe(true);
    expect(s.installmentPayments).toBe(1_250_000);
    expect(s.remaining).toBe(28_000_000 - 6_600_000 - 1_250_000);
    expect(s.debtRatio).toBeCloseTo(1_250_000 / 28_000_000, 10);
  });

  it("does not flag a month with an actual income row", () => {
    const s = calculateMonthlySummary({
      ...base,
      month: "2026-12",
      recurringIncomes: [salary],
    });
    expect(s.income).toBe(29_500_000);
    expect(s.isProjected).toBe(false);
  });
});
