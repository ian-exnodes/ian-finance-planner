import { describe, expect, it } from "vitest";

import type { InstallmentInput } from "./installments";
import {
  findEarliestSafePurchaseMonth,
  getWishlistMonthlyImpact,
  projectWishlistPurchase,
  type WishlistFinanceData,
} from "./wishlist";

function installment(
  monthly: number,
  start_month: string,
  months: number
): InstallmentInput {
  return {
    total_amount: monthly * months,
    months,
    monthly_payment: monthly,
    start_month,
    status: "active",
  };
}

const salary = { amount: 20_000_000, start_month: "2026-01", end_month: null };

function data(overrides: Partial<WishlistFinanceData> = {}): WishlistFinanceData {
  return {
    incomes: [],
    recurringIncomes: [salary],
    installments: [],
    creditTransactions: [],
    ...overrides,
  };
}

describe("getWishlistMonthlyImpact", () => {
  it("splits the price over the payment months", () => {
    expect(getWishlistMonthlyImpact({ price: 12_000_000, months: 6 })).toBe(
      2_000_000
    );
    expect(getWishlistMonthlyImpact({ price: 5_000_000, months: 1 })).toBe(
      5_000_000
    );
    expect(getWishlistMonthlyImpact({ price: 5_000_000, months: 0 })).toBe(
      5_000_000
    );
  });
});

describe("projectWishlistPurchase", () => {
  it("adds the item's monthly payment to that month's debt", () => {
    const result = projectWishlistPurchase(
      { price: 12_000_000, months: 6 },
      "2027-01",
      data({ installments: [installment(3_000_000, "2026-10", 12)] })
    );
    expect(result.monthlyImpact).toBe(2_000_000);
    expect(result.currentRatio).toBeCloseTo(0.15);
    expect(result.projectedRatio).toBeCloseTo(0.25);
    expect(result.decision).toBe("Nên cân nhắc");
  });

  it("uses the actual income row over the forecast", () => {
    const result = projectWishlistPurchase(
      { price: 4_000_000, months: 1 },
      "2027-01",
      data({
        incomes: [{ month: "2027-01", salary: 40_000_000, bonus: 0, other: 0 }],
      })
    );
    expect(result.projectedRatio).toBeCloseTo(0.1);
    expect(result.decision).toBe("Có thể mua");
  });

  it("cannot recommend a month without income", () => {
    const result = projectWishlistPurchase(
      { price: 1_000_000, months: 1 },
      "2027-01",
      data({ recurringIncomes: [] })
    );
    expect(result.projectedRatio).toBeNull();
    expect(result.decision).toBe("Không nên mua lúc này");
  });
});

describe("findEarliestSafePurchaseMonth", () => {
  it("returns the current month when it is already safe", () => {
    expect(
      findEarliestSafePurchaseMonth(
        { price: 6_000_000, months: 6 },
        data(),
        "2026-12"
      )
    ).toBe("2026-12");
  });

  it("waits until an existing installment ends", () => {
    // 3tr/month through 03/2027; the item adds 2tr → 25% until then, 10% after
    const result = findEarliestSafePurchaseMonth(
      { price: 12_000_000, months: 6 },
      data({ installments: [installment(3_000_000, "2026-10", 6)] }),
      "2026-12"
    );
    expect(result).toBe("2027-04");
  });

  it("skips months with a heavy card statement", () => {
    const result = findEarliestSafePurchaseMonth(
      { price: 2_000_000, months: 1 },
      data({
        creditTransactions: [
          {
            card_id: "card",
            amount: 5_000_000,
            statement_month: "2026-12",
            paid: false,
          },
        ],
      }),
      "2026-12"
    );
    expect(result).toBe("2027-01");
  });

  it("uses forecast income only while a recurring income is active", () => {
    const result = findEarliestSafePurchaseMonth(
      { price: 2_000_000, months: 1 },
      data({
        recurringIncomes: [
          { amount: 20_000_000, start_month: "2027-03", end_month: null },
        ],
      }),
      "2026-12"
    );
    expect(result).toBe("2027-03");
  });

  it("returns null when no month in the horizon is safe", () => {
    expect(
      findEarliestSafePurchaseMonth(
        { price: 60_000_000, months: 6 },
        data(),
        "2026-12"
      )
    ).toBeNull();
    expect(
      findEarliestSafePurchaseMonth(
        { price: 1_000_000, months: 1 },
        data({ recurringIncomes: [] }),
        "2026-12"
      )
    ).toBeNull();
  });

  it("looks no further than the horizon", () => {
    const lateSalary = [
      { amount: 20_000_000, start_month: "2028-01", end_month: null },
    ];
    const item = { price: 1_000_000, months: 1 };
    // 2028-01 is 13 months after 2026-12 → outside the default 12-month horizon
    expect(
      findEarliestSafePurchaseMonth(
        item,
        data({ recurringIncomes: lateSalary }),
        "2026-12"
      )
    ).toBeNull();
    expect(
      findEarliestSafePurchaseMonth(
        item,
        data({ recurringIncomes: lateSalary }),
        "2027-01"
      )
    ).toBe("2028-01");
  });
});
