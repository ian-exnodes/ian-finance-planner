import { describe, expect, it } from "vitest";

import {
  getPaymentsBetween,
  getPaymentsForMonth,
  getUpcomingPayments,
  type PaymentSources,
} from "./upcoming-payments";

function sources(overrides: Partial<PaymentSources> = {}): PaymentSources {
  return {
    fixedCosts: [],
    installments: [],
    creditCards: [],
    creditTransactions: [],
    ...overrides,
  };
}

const rent = { id: "rent", name: "Tiền thuê nhà", amount: 5_000_000, due_day: 5 };
const endOfMonthBill = {
  id: "eom",
  name: "Phí quản lý",
  amount: 400_000,
  due_day: 31,
};
const noDueDay = { id: "gas", name: "Xăng xe", amount: 500_000, due_day: null };

const phone = {
  id: "phone",
  item_name: "Điện thoại",
  total_amount: 12_000_000,
  months: 6,
  monthly_payment: null,
  start_month: "2026-10",
  due_day: 30,
  status: "active" as const,
};

const card = { id: "card", name: "Thẻ tín dụng", due_day: 15 };

function tx(amount: number, statement_month: string, paid = false) {
  return {
    card_id: "card",
    amount,
    statement_month,
    paid,
    due_date: null as string | null,
  };
}

describe("getPaymentsForMonth", () => {
  it("clamps due days 29–31 to the last day of a shorter month", () => {
    const data = sources({
      fixedCosts: [endOfMonthBill],
      installments: [phone],
    });
    const february = getPaymentsForMonth("2027-02", data);
    expect(february.map((p) => [p.name, p.date])).toEqual([
      ["Điện thoại", "2027-02-28"],
      ["Phí quản lý", "2027-02-28"],
    ]);

    const january = getPaymentsForMonth("2027-01", data);
    expect(january.map((p) => [p.name, p.date])).toEqual([
      ["Điện thoại", "2027-01-30"],
      ["Phí quản lý", "2027-01-31"],
    ]);

    // leap year: February has 29 days
    expect(
      getPaymentsForMonth("2028-02", sources({ fixedCosts: [endOfMonthBill] }))[0]
        .date
    ).toBe("2028-02-29");
    // 30-day month
    expect(
      getPaymentsForMonth("2027-04", sources({ fixedCosts: [endOfMonthBill] }))[0]
        .date
    ).toBe("2027-04-30");
  });

  it("lists installments only while active and within start→end", () => {
    const data = sources({ installments: [phone] });
    expect(getPaymentsForMonth("2026-09", data)).toEqual([]);
    expect(getPaymentsForMonth("2026-10", data)).toHaveLength(1);
    expect(getPaymentsForMonth("2027-03", data)[0]).toMatchObject({
      key: "installment:phone:2027-03",
      amount: 2_000_000,
      date: "2027-03-30",
    });
    expect(getPaymentsForMonth("2027-04", data)).toEqual([]);

    const paid = sources({
      installments: [{ ...phone, status: "paid" as const }],
    });
    expect(getPaymentsForMonth("2026-12", paid)).toEqual([]);
    const paused = sources({
      installments: [{ ...phone, status: "paused" as const }],
    });
    expect(getPaymentsForMonth("2026-12", paused)).toEqual([]);
  });

  it("sums a card's unpaid statement and dates it on the card's due day", () => {
    const data = sources({
      creditCards: [card],
      creditTransactions: [
        tx(1_000_000, "2027-01"),
        tx(250_000, "2027-01"),
        tx(900_000, "2027-01", true),
        tx(700_000, "2027-02"),
      ],
    });
    expect(getPaymentsForMonth("2027-01", data)).toEqual([
      {
        key: "credit_card:card:2027-01",
        sourceType: "credit_card",
        sourceId: "card",
        month: "2027-01",
        date: "2027-01-15",
        name: "Thẻ tín dụng",
        amount: 1_250_000,
      },
    ]);
    expect(getPaymentsForMonth("2027-03", data)).toEqual([]);
  });

  it("falls back to the transactions' due date when the card has no due day", () => {
    const data = sources({
      creditCards: [{ ...card, due_day: null }],
      creditTransactions: [
        { ...tx(1_000_000, "2027-01"), due_date: "2027-01-20" },
        tx(500_000, "2027-01"),
      ],
    });
    expect(getPaymentsForMonth("2027-01", data)[0].date).toBe("2027-01-20");
  });

  it("keeps sources without a due day, undated and last", () => {
    const result = getPaymentsForMonth(
      "2027-01",
      sources({ fixedCosts: [noDueDay, rent] })
    );
    expect(result.map((p) => [p.name, p.date])).toEqual([
      ["Tiền thuê nhà", "2027-01-05"],
      ["Xăng xe", null],
    ]);
  });
});

describe("getUpcomingPayments", () => {
  const data = sources({
    fixedCosts: [rent, endOfMonthBill, noDueDay],
    installments: [phone],
    creditCards: [card],
    creditTransactions: [tx(1_000_000, "2026-12"), tx(800_000, "2027-01")],
  });

  it("covers today through the next 7 days across a year boundary", () => {
    const result = getUpcomingPayments("2026-12-28", 7, data);
    expect(result.map((p) => [p.date, p.name, p.amount])).toEqual([
      ["2026-12-30", "Điện thoại", 2_000_000],
      ["2026-12-31", "Phí quản lý", 400_000],
    ]);
  });

  it("includes both ends of the window", () => {
    // 29/12 + 7 days = 05/01 → rent due 05/01 is included
    const result = getUpcomingPayments("2026-12-29", 7, data);
    expect(result.map((p) => p.key)).toEqual([
      "installment:phone:2026-12",
      "fixed_cost:eom:2026-12",
      "fixed_cost:rent:2027-01",
    ]);
    // a payment due today is included
    expect(
      getUpcomingPayments("2026-12-30", 0, data).map((p) => p.key)
    ).toEqual(["installment:phone:2026-12"]);
  });

  it("leaves out undated sources and anything outside the window", () => {
    const result = getUpcomingPayments("2027-01-06", 7, data);
    expect(result).toEqual([]);
    const next = getUpcomingPayments("2027-01-08", 7, data);
    expect(next.map((p) => p.key)).toEqual(["credit_card:card:2027-01"]);
  });

  it("uses the clamped date when the window ends in February", () => {
    const result = getUpcomingPayments("2027-02-25", 7, data);
    expect(result.map((p) => [p.date, p.name])).toEqual([
      ["2027-02-28", "Điện thoại"],
      ["2027-02-28", "Phí quản lý"],
    ]);
  });
});

describe("getPaymentsBetween", () => {
  it("returns nothing for an inverted range", () => {
    expect(
      getPaymentsBetween(
        "2027-01-10",
        "2027-01-01",
        sources({ fixedCosts: [rent] })
      )
    ).toEqual([]);
  });

  it("spans several months in date order", () => {
    const result = getPaymentsBetween(
      "2026-12-01",
      "2027-02-28",
      sources({ fixedCosts: [rent] })
    );
    expect(result.map((p) => p.date)).toEqual([
      "2026-12-05",
      "2027-01-05",
      "2027-02-05",
    ]);
  });
});
