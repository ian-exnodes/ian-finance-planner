import { describe, expect, it } from "vitest";

import {
  getOverduePayments,
  getPaymentStatusesForMonth,
  getUpcomingPaymentStatuses,
  isDebtPayment,
  splitPayments,
  type PaymentRecordInput,
} from "./payment-status";
import type { PaymentSources } from "./upcoming-payments";

const rent = { id: "rent", name: "Tiền thuê nhà", amount: 5_000_000, due_day: 5 };
const internet = { id: "net", name: "Internet", amount: 300_000, due_day: 15 };
const gas = { id: "gas", name: "Xăng xe", amount: 500_000, due_day: null };

const phone = {
  id: "phone",
  item_name: "Điện thoại",
  total_amount: 12_000_000,
  months: 12,
  monthly_payment: null,
  start_month: "2026-10",
  due_day: 10,
  status: "active" as const,
};

const card = { id: "card", name: "Thẻ tín dụng", due_day: 20 };

function tx(amount: number, statement_month: string, paid = false) {
  return {
    card_id: "card",
    amount,
    statement_month,
    paid,
    due_date: null as string | null,
  };
}

function sources(overrides: Partial<PaymentSources> = {}): PaymentSources {
  return {
    fixedCosts: [rent, internet, gas],
    installments: [phone],
    creditCards: [card],
    creditTransactions: [tx(1_000_000, "2026-12"), tx(600_000, "2026-12")],
    ...overrides,
  };
}

function record(
  source_type: string,
  source_id: string,
  month: string,
  amount: number
): PaymentRecordInput {
  return { source_type, source_id, month, amount };
}

const TODAY = "2026-12-12";

function byName(month: string, data: PaymentSources, records: PaymentRecordInput[]) {
  return Object.fromEntries(
    getPaymentStatusesForMonth(month, data, records, TODAY).map((p) => [
      p.name,
      p,
    ])
  );
}

describe("getPaymentStatusesForMonth", () => {
  it("treats every period as unpaid when nothing is recorded", () => {
    const statuses = getPaymentStatusesForMonth("2026-12", sources(), [], TODAY);
    expect(statuses.every((p) => !p.isPaid && p.paidAmount === 0)).toBe(true);
    expect(statuses.every((p) => p.remainingAmount === p.amount)).toBe(true);
  });

  it("marks a fixed cost or installment paid only for the recorded month", () => {
    const records = [
      record("fixed_cost", "rent", "2026-12", 5_000_000),
      record("installment", "phone", "2026-11", 1_000_000),
    ];
    const december = byName("2026-12", sources(), records);
    expect(december["Tiền thuê nhà"].isPaid).toBe(true);
    expect(december["Tiền thuê nhà"].remainingAmount).toBe(0);
    expect(december["Điện thoại"].isPaid).toBe(false);

    const november = byName("2026-11", sources(), records);
    expect(november["Tiền thuê nhà"].isPaid).toBe(false);
    expect(november["Điện thoại"].isPaid).toBe(true);
  });

  it("goes back to unpaid once the record is removed (untick)", () => {
    const ticked = byName("2026-12", sources(), [
      record("fixed_cost", "rent", "2026-12", 5_000_000),
    ]);
    const unticked = byName("2026-12", sources(), []);
    expect(ticked["Tiền thuê nhà"].isPaid).toBe(true);
    expect(unticked["Tiền thuê nhà"].isPaid).toBe(false);
    expect(unticked["Tiền thuê nhà"].remainingAmount).toBe(5_000_000);
  });

  it("keeps the amount that was recorded when the source changes later", () => {
    const raised = sources({ fixedCosts: [{ ...rent, amount: 5_500_000 }] });
    const december = byName("2026-12", raised, [
      record("fixed_cost", "rent", "2026-12", 5_000_000),
    ]);
    expect(december["Tiền thuê nhà"]).toMatchObject({
      amount: 5_000_000,
      paidAmount: 5_000_000,
      remainingAmount: 0,
      isPaid: true,
    });
  });

  it("does not mix up sources that share an id across types", () => {
    const data = sources({
      fixedCosts: [{ ...rent, id: "same" }],
      installments: [{ ...phone, id: "same" }],
    });
    const december = byName("2026-12", data, [
      record("installment", "same", "2026-12", 1_000_000),
    ]);
    expect(december["Điện thoại"].isPaid).toBe(true);
    expect(december["Tiền thuê nhà"].isPaid).toBe(false);
  });

  it("derives a card statement from its transactions' paid flags", () => {
    const partly = byName(
      "2026-12",
      sources({
        creditTransactions: [
          tx(1_000_000, "2026-12", true),
          tx(600_000, "2026-12"),
        ],
      }),
      []
    );
    expect(partly["Thẻ tín dụng"]).toMatchObject({
      amount: 1_600_000,
      paidAmount: 1_000_000,
      remainingAmount: 600_000,
      isPaid: false,
    });

    const settled = byName(
      "2026-12",
      sources({
        creditTransactions: [
          tx(1_000_000, "2026-12", true),
          tx(600_000, "2026-12", true),
        ],
      }),
      []
    );
    expect(settled["Thẻ tín dụng"]).toMatchObject({
      amount: 1_600_000,
      paidAmount: 1_600_000,
      remainingAmount: 0,
      isPaid: true,
    });
  });

  it("flags unpaid periods with a due date before today as overdue", () => {
    const december = byName("2026-12", sources(), [
      record("fixed_cost", "rent", "2026-12", 5_000_000),
    ]);
    // due 05/12, paid
    expect(december["Tiền thuê nhà"].isOverdue).toBe(false);
    // due 10/12, unpaid, today is 12/12
    expect(december["Điện thoại"].isOverdue).toBe(true);
    // due 15/12 and 20/12: not yet
    expect(december["Internet"].isOverdue).toBe(false);
    expect(december["Thẻ tín dụng"].isOverdue).toBe(false);
    // no due day: never overdue
    expect(december["Xăng xe"].isOverdue).toBe(false);
  });

  it("is not overdue on the due date itself", () => {
    const statuses = getPaymentStatusesForMonth(
      "2026-12",
      sources(),
      [],
      "2026-12-10"
    );
    expect(statuses.find((p) => p.name === "Điện thoại")?.isOverdue).toBe(
      false
    );
  });
});

describe("splitPayments", () => {
  it("splits the month into paid and remaining, and paid + remaining = total", () => {
    const statuses = getPaymentStatusesForMonth(
      "2026-12",
      sources({
        creditTransactions: [
          tx(1_000_000, "2026-12", true),
          tx(600_000, "2026-12"),
        ],
      }),
      [record("fixed_cost", "rent", "2026-12", 5_000_000)],
      TODAY
    );
    const split = splitPayments(statuses);
    // rent 5tr + internet 300k + gas 500k + phone 1tr + card 1.6tr
    expect(split.total).toBe(8_400_000);
    // rent 5tr + card 1tr
    expect(split.paid).toBe(6_000_000);
    expect(split.remaining).toBe(2_400_000);
    expect(split.paid + split.remaining).toBe(split.total);
    // only the phone installment (due 10/12) is late
    expect(split.overdue).toBe(1_000_000);
    expect(split.overdueCount).toBe(1);
  });

  it("covers only debts when filtered with isDebtPayment", () => {
    const statuses = getPaymentStatusesForMonth(
      "2026-12",
      sources(),
      [record("installment", "phone", "2026-12", 1_000_000)],
      TODAY
    );
    const split = splitPayments(statuses.filter(isDebtPayment));
    expect(split).toEqual({
      total: 2_600_000,
      paid: 1_000_000,
      remaining: 1_600_000,
      overdue: 0,
      overdueCount: 0,
    });
  });

  it("returns zeros for an empty list", () => {
    expect(splitPayments([])).toEqual({
      total: 0,
      paid: 0,
      remaining: 0,
      overdue: 0,
      overdueCount: 0,
    });
  });
});

describe("getUpcomingPaymentStatuses", () => {
  it("keeps paid periods in the window so they can be unticked", () => {
    const upcoming = getUpcomingPaymentStatuses("2026-12-12", 7, sources(), [
      record("fixed_cost", "net", "2026-12", 300_000),
    ]);
    expect(upcoming.map((p) => [p.name, p.date, p.isPaid])).toEqual([
      ["Internet", "2026-12-15", true],
    ]);
  });

  it("includes a fully paid card statement", () => {
    const upcoming = getUpcomingPaymentStatuses(
      "2026-12-15",
      7,
      sources({
        fixedCosts: [],
        installments: [],
        creditTransactions: [tx(1_000_000, "2026-12", true)],
      }),
      []
    );
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0]).toMatchObject({ name: "Thẻ tín dụng", isPaid: true });
  });
});

describe("getOverduePayments", () => {
  it("lists unpaid periods due before today within the lookback window", () => {
    const overdue = getOverduePayments("2026-12-12", 30, sources(), [
      record("fixed_cost", "rent", "2026-12", 5_000_000),
    ]);
    expect(overdue.map((p) => [p.name, p.date])).toEqual([
      // window is 12/11 → 11/12; rent 05/11 and phone 10/11 fall outside
      ["Internet", "2026-11-15"],
      ["Điện thoại", "2026-12-10"],
    ]);
  });

  it("crosses the month boundary and drops periods once they are paid", () => {
    const data = sources({ creditTransactions: [] });
    const records = [
      record("fixed_cost", "rent", "2026-12", 5_000_000),
      record("fixed_cost", "net", "2026-12", 300_000),
    ];
    const before = getOverduePayments("2027-01-02", 30, data, records);
    expect(before.map((p) => [p.name, p.date])).toEqual([
      ["Điện thoại", "2026-12-10"],
    ]);

    const after = getOverduePayments("2027-01-02", 30, data, [
      ...records,
      record("installment", "phone", "2026-12", 1_000_000),
    ]);
    expect(after).toEqual([]);
  });

  it("never includes today or later, nor undated periods", () => {
    const overdue = getOverduePayments("2026-12-05", 30, sources(), []);
    expect(overdue.some((p) => p.date >= "2026-12-05")).toBe(false);
    expect(overdue.some((p) => p.name === "Xăng xe")).toBe(false);
  });
});
