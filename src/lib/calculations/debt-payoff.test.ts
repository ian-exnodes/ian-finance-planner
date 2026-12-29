import { describe, expect, it } from "vitest";

import {
  MAX_PAYOFF_MONTHS,
  buildPayoffDebts,
  getCardMinimumPayment,
  getInstallmentPayoffBalance,
  simulatePayoff,
  type PayoffDebt,
} from "./debt-payoff";

function debt(
  id: string,
  balance: number,
  annualRate: number,
  minPayment: number
): PayoffDebt {
  return { id, name: id, kind: "installment", balance, annualRate, minPayment };
}

describe("simulatePayoff", () => {
  it("pays a 0% debt in balance / payment months with no interest", () => {
    const result = simulatePayoff([debt("a", 12_000_000, 0, 1_000_000)], 0, "minimum");

    expect(result.paidOff).toBe(true);
    expect(result.months).toBe(12);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPaid).toBe(12_000_000);
    expect(result.balances).toHaveLength(13);
    expect(result.balances[0]).toBe(12_000_000);
    expect(result.balances[1]).toBe(11_000_000);
    expect(result.balances[12]).toBe(0);
    expect(result.payoffOrder).toEqual([{ id: "a", name: "a", month: 12 }]);
  });

  it("an extra payment shortens a 0% debt", () => {
    const debts = [debt("a", 12_000_000, 0, 1_000_000)];

    expect(simulatePayoff(debts, 1_000_000, "snowball").months).toBe(6);
    expect(simulatePayoff(debts, 1_000_000, "avalanche").months).toBe(6);
    expect(simulatePayoff(debts, 500_000, "snowball").months).toBe(8);
  });

  it("the minimum strategy ignores the extra payment", () => {
    const debts = [debt("a", 12_000_000, 0, 1_000_000)];

    expect(simulatePayoff(debts, 5_000_000, "minimum").months).toBe(12);
  });

  it("adds monthly interest before each payment", () => {
    // 12%/year = 1%/month on 10.000.000 with 1.000.000 paid each month
    const result = simulatePayoff([debt("a", 10_000_000, 12, 1_000_000)], 0, "minimum");

    expect(result.balances.slice(0, 4)).toEqual([
      10_000_000, 9_100_000, 8_191_000, 7_272_910,
    ]);
    expect(result.months).toBe(11);
    expect(result.paidOff).toBe(true);
    expect(result.totalInterest).toBeGreaterThan(0);
    expect(result.totalPaid - result.totalInterest).toBe(10_000_000);
  });

  it("an extra payment cuts both the time and the interest", () => {
    const debts = [debt("a", 10_000_000, 12, 1_000_000)];
    const base = simulatePayoff(debts, 0, "snowball");
    const faster = simulatePayoff(debts, 1_000_000, "snowball");

    expect(faster.months).toBeLessThan(base.months);
    expect(faster.totalInterest).toBeLessThan(base.totalInterest);
    expect(faster.totalPaid - faster.totalInterest).toBe(10_000_000);
  });

  it("snowball clears the smallest balance first, avalanche the highest rate", () => {
    const debts = [
      debt("small-cheap", 3_000_000, 5, 500_000),
      debt("big-costly", 20_000_000, 30, 1_000_000),
    ];
    const snowball = simulatePayoff(debts, 2_000_000, "snowball");
    const avalanche = simulatePayoff(debts, 2_000_000, "avalanche");

    // Snowball: 2.500.000 a month into the small debt clears it in month 2
    expect(snowball.payoffOrder[0]).toMatchObject({ id: "small-cheap", month: 2 });
    // Avalanche leaves the small debt on its 500.000 minimum: 7 months
    expect(avalanche.payoffOrder.find((d) => d.id === "small-cheap")?.month).toBe(7);
    expect(avalanche.totalInterest).toBeLessThan(snowball.totalInterest);
    expect(avalanche.months).toBeLessThanOrEqual(snowball.months);
  });

  it("both strategies behave the same when every debt is 0%", () => {
    const debts = [
      debt("a", 2_000_000, 0, 1_000_000),
      debt("b", 10_000_000, 0, 1_000_000),
    ];
    const snowball = simulatePayoff(debts, 1_000_000, "snowball");
    const avalanche = simulatePayoff(debts, 1_000_000, "avalanche");

    expect(snowball.totalInterest).toBe(0);
    expect(avalanche.totalInterest).toBe(0);
    expect(avalanche.months).toBe(snowball.months);
    expect(avalanche.payoffOrder).toEqual(snowball.payoffOrder);
  });

  it("rolls a cleared debt's minimum into the next one, except for minimum-only", () => {
    const debts = [
      debt("a", 2_000_000, 0, 1_000_000),
      debt("b", 10_000_000, 0, 1_000_000),
    ];

    // minimum: b keeps getting only its own 1.000.000
    expect(simulatePayoff(debts, 0, "minimum").months).toBe(10);
    // snowball: from month 3 b gets 2.000.000 → 8.000.000 left takes 4 more months
    const snowball = simulatePayoff(debts, 0, "snowball");
    expect(snowball.months).toBe(6);
    expect(snowball.payoffOrder).toEqual([
      { id: "a", name: "a", month: 2 },
      { id: "b", name: "b", month: 6 },
    ]);
    expect(snowball.totalPaid).toBe(12_000_000);
  });

  it("passes what is left of the pool to the next debt in the same month", () => {
    const debts = [
      debt("a", 1_500_000, 0, 1_000_000),
      debt("b", 5_000_000, 0, 1_000_000),
    ];
    // Month 1: a 1.500.000 → 500.000 → paid by the pool (1.000.000), 500.000 spills to b
    const result = simulatePayoff(debts, 1_000_000, "snowball");

    expect(result.payoffOrder[0]).toEqual({ id: "a", name: "a", month: 1 });
    expect(result.balances[1]).toBe(3_500_000);
    expect(result.months).toBe(3);
    expect(result.totalPaid).toBe(6_500_000);
  });

  it("flags a plan whose payment never beats the interest", () => {
    // 24%/year on 10.000.000 = 200.000 interest a month, only 100.000 paid
    const result = simulatePayoff([debt("a", 10_000_000, 24, 100_000)], 0, "minimum");

    expect(result.paidOff).toBe(false);
    expect(result.months).toBe(MAX_PAYOFF_MONTHS);
    expect(result.payoffOrder).toEqual([]);
  });

  it("the same debt becomes payable once extra money is added", () => {
    const result = simulatePayoff([debt("a", 10_000_000, 24, 100_000)], 900_000, "avalanche");

    expect(result.paidOff).toBe(true);
    expect(result.months).toBeLessThan(MAX_PAYOFF_MONTHS);
  });

  it("returns an empty plan when nothing is owed", () => {
    const result = simulatePayoff([debt("done", 0, 10, 500_000)], 1_000_000, "snowball");

    expect(result).toMatchObject({
      paidOff: true,
      months: 0,
      totalInterest: 0,
      totalPaid: 0,
      balances: [0],
      payoffOrder: [],
    });
  });

  it("treats a negative extra payment as zero", () => {
    const debts = [debt("a", 12_000_000, 0, 1_000_000)];

    expect(simulatePayoff(debts, -3_000_000, "snowball").months).toBe(12);
  });
});

describe("getInstallmentPayoffBalance", () => {
  it("is payment × months without interest", () => {
    expect(getInstallmentPayoffBalance(1_250_000, 9, 0)).toBe(11_250_000);
    expect(getInstallmentPayoffBalance(1_250_000, 9, null)).toBe(11_250_000);
  });

  it("is the present value of the remaining payments with interest", () => {
    const balance = getInstallmentPayoffBalance(1_000_000, 12, 12);

    // Annuity factor for 1%/month over 12 months is 11,2551
    expect(Math.round(balance)).toBe(11_255_077);
    expect(balance).toBeLessThan(12_000_000);
  });

  it("gives a balance the fixed payment clears in exactly the remaining months", () => {
    const balance = getInstallmentPayoffBalance(1_050_000, 23, 18);
    const result = simulatePayoff(
      [debt("laptop", balance, 18, 1_050_000)],
      0,
      "minimum"
    );

    expect(result.months).toBe(23);
    expect(result.totalPaid).toBe(23 * 1_050_000);
    expect(result.totalInterest).toBe(23 * 1_050_000 - Math.round(balance));
  });

  it("is 0 when nothing is left to pay", () => {
    expect(getInstallmentPayoffBalance(1_000_000, 0, 12)).toBe(0);
    expect(getInstallmentPayoffBalance(0, 5, 12)).toBe(0);
  });
});

describe("getCardMinimumPayment", () => {
  it("is 5% of the balance, at least 100.000, never above the balance", () => {
    expect(getCardMinimumPayment(10_000_000)).toBe(500_000);
    expect(getCardMinimumPayment(1_100_000)).toBe(100_000);
    expect(getCardMinimumPayment(60_000)).toBe(60_000);
    expect(getCardMinimumPayment(0)).toBe(0);
  });
});

describe("buildPayoffDebts", () => {
  const installment = {
    id: "i1",
    item_name: "Điện thoại",
    total_amount: 15_000_000,
    months: 12,
    monthly_payment: null,
    start_month: "2026-09",
    status: "active" as const,
    interest_rate: null,
  };
  const card = { id: "c1", name: "Thẻ A", interest_rate: 30 };

  it("turns active installments and unpaid card spending into debts", () => {
    const debts = buildPayoffDebts(
      [installment],
      [card],
      [
        { card_id: "c1", amount: 450_000, paid: false },
        { card_id: "c1", amount: 650_000, paid: false },
        { card_id: "c1", amount: 1_200_000, paid: true },
      ],
      "2026-12"
    );

    expect(debts).toEqual([
      {
        id: "i1",
        name: "Điện thoại",
        kind: "installment",
        balance: 11_250_000, // 9 months left × 1.250.000
        annualRate: 0,
        minPayment: 1_250_000,
      },
      {
        id: "c1",
        name: "Thẻ A",
        kind: "credit_card",
        balance: 1_100_000,
        annualRate: 30,
        minPayment: 100_000,
      },
    ]);
  });

  it("skips paid, paused and finished installments and cards with nothing owed", () => {
    const debts = buildPayoffDebts(
      [
        { ...installment, id: "paid", status: "paid" },
        { ...installment, id: "paused", status: "paused" },
        { ...installment, id: "ended", start_month: "2025-01" },
      ],
      [card],
      [{ card_id: "c1", amount: 900_000, paid: true }],
      "2026-12"
    );

    expect(debts).toEqual([]);
  });

  it("uses the interest rate to value an installment below its remaining payments", () => {
    const [withRate] = buildPayoffDebts(
      [{ ...installment, interest_rate: 20 }],
      [],
      [],
      "2026-12"
    );

    expect(withRate.annualRate).toBe(20);
    expect(withRate.minPayment).toBe(1_250_000);
    expect(withRate.balance).toBeLessThan(11_250_000);
    expect(withRate.balance).toBeGreaterThan(10_000_000);
  });
});
