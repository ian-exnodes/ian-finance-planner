import { describe, expect, it } from "vitest";

import {
  calculateSafeToSpend,
  getCardSpendingForMonth,
  getDaysLeftInMonth,
  type CardSpendingInput,
} from "./safe-to-spend";

function tx(
  date: string,
  amount: number,
  statement_month: string,
  paid = false
): CardSpendingInput {
  return { date, amount, statement_month, paid };
}

describe("getCardSpendingForMonth", () => {
  it("sums purchases by purchase date, not statement month", () => {
    const transactions = [
      tx("2026-12-03", 500_000, "2027-01"),
      tx("2026-12-20", 300_000, "2027-01"),
      tx("2026-11-30", 900_000, "2027-01"),
      tx("2027-01-02", 700_000, "2027-01"),
    ];
    expect(getCardSpendingForMonth(transactions, "2026-12")).toBe(800_000);
  });

  it("skips unpaid purchases already counted in the month's debt", () => {
    const transactions = [
      // billed to December's statement and still unpaid → already in totalDebt
      tx("2026-12-02", 400_000, "2026-12", false),
      // same statement but already paid → not in totalDebt, so it counts here
      tx("2026-12-05", 250_000, "2026-12", true),
    ];
    expect(getCardSpendingForMonth(transactions, "2026-12")).toBe(250_000);
  });

  it("returns 0 without transactions", () => {
    expect(getCardSpendingForMonth([], "2026-12")).toBe(0);
  });
});

describe("getDaysLeftInMonth", () => {
  it("counts today in the current month", () => {
    expect(getDaysLeftInMonth("2026-12", "2026-12-28")).toBe(4);
    expect(getDaysLeftInMonth("2026-12", "2026-12-31")).toBe(1);
    expect(getDaysLeftInMonth("2026-12", "2026-12-01")).toBe(31);
  });

  it("gives a future month all its days and a past month none", () => {
    expect(getDaysLeftInMonth("2027-02", "2026-12-28")).toBe(28);
    expect(getDaysLeftInMonth("2026-11", "2026-12-28")).toBe(0);
  });
});

describe("calculateSafeToSpend", () => {
  const base = {
    month: "2026-12",
    today: "2026-12-28",
    income: 29_500_000,
    fixedCosts: 6_600_000,
    totalDebt: 3_400_000,
  };

  it("subtracts fixed costs, debt and card spending, then splits per day", () => {
    const result = calculateSafeToSpend({
      ...base,
      creditTransactions: [tx("2026-12-10", 1_500_000, "2027-01")],
    });
    expect(result.cardSpending).toBe(1_500_000);
    expect(result.amount).toBe(18_000_000);
    expect(result.daysLeft).toBe(4);
    expect(result.perDay).toBe(4_500_000);
    expect(result.isOver).toBe(false);
  });

  it("rounds the daily amount down", () => {
    const result = calculateSafeToSpend({
      ...base,
      today: "2026-12-29",
      income: 20_000_000,
      creditTransactions: [],
    });
    expect(result.amount).toBe(10_000_000);
    expect(result.daysLeft).toBe(3);
    expect(result.perDay).toBe(3_333_333);
  });

  it("flags an overspent month and gives no daily amount", () => {
    const result = calculateSafeToSpend({
      ...base,
      income: 9_000_000,
      creditTransactions: [],
    });
    expect(result.amount).toBe(-1_000_000);
    expect(result.isOver).toBe(true);
    expect(result.perDay).toBeNull();
  });

  it("gives no daily amount when exactly nothing is left", () => {
    const result = calculateSafeToSpend({
      ...base,
      income: 10_000_000,
      creditTransactions: [],
    });
    expect(result.amount).toBe(0);
    expect(result.isOver).toBe(false);
    expect(result.perDay).toBeNull();
  });

  it("gives no daily amount for a month that is over", () => {
    const result = calculateSafeToSpend({
      ...base,
      month: "2026-11",
      creditTransactions: [],
    });
    expect(result.daysLeft).toBe(0);
    expect(result.perDay).toBeNull();
  });

  it("spreads a future month over all its days", () => {
    const result = calculateSafeToSpend({
      ...base,
      month: "2027-02",
      income: 38_000_000,
      creditTransactions: [],
    });
    expect(result.daysLeft).toBe(28);
    expect(result.perDay).toBe(1_000_000);
  });
});
