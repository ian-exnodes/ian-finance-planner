import type { CreditCard, CreditTransaction, Installment } from "@/types";
import { getMonthlyPayment, getRemainingMonths } from "./installments";

/**
 * minimum   — pay only each debt's minimum; nothing extra, nothing rolled over
 * snowball  — minimums + extra, everything spare goes to the smallest balance
 * avalanche — minimums + extra, everything spare goes to the highest rate
 */
export type PayoffStrategy = "minimum" | "snowball" | "avalanche";

export const PAYOFF_STRATEGIES: PayoffStrategy[] = [
  "minimum",
  "snowball",
  "avalanche",
];

export interface PayoffDebt {
  id: string;
  name: string;
  kind: "installment" | "credit_card";
  /** Amount still owed today */
  balance: number;
  /** % per year; 0 = no interest */
  annualRate: number;
  /** Fixed amount paid every month until this debt is cleared */
  minPayment: number;
}

export interface PayoffResult {
  strategy: PayoffStrategy;
  /** False when the debts are still open after MAX_PAYOFF_MONTHS */
  paidOff: boolean;
  /** Months until debt-free; month 1 is the current month */
  months: number;
  totalInterest: number;
  totalPaid: number;
  /** balances[0] = total owed today, balances[i] = total owed after month i */
  balances: number[];
  /** Debts in the order they are cleared, with the month (1-based) */
  payoffOrder: { id: string; name: string; month: number }[];
}

/** Simulation stops here so a payment below the interest cannot loop forever */
export const MAX_PAYOFF_MONTHS = 600;

/** Card minimum assumed by the plan: 5% of the balance, at least 100.000 ₫ */
export const CARD_MIN_PAYMENT_RATE = 0.05;
export const CARD_MIN_PAYMENT_FLOOR = 100_000;

// Balances are kept unrounded while simulating; anything under half a đồng is paid.
const PAID_THRESHOLD = 0.5;

function monthlyRate(annualRate: number | null | undefined): number {
  if (annualRate == null || !(annualRate > 0)) return 0;
  return annualRate / 100 / 12;
}

/**
 * Simulate paying off debts month by month.
 * Each month: interest is added, every open debt gets its minimum, then (for
 * snowball / avalanche) `extra` plus the minimums of debts already cleared go
 * to the debt the strategy targets.
 */
export function simulatePayoff(
  debts: PayoffDebt[],
  extra: number,
  strategy: PayoffStrategy
): PayoffResult {
  const open = debts
    .filter((d) => d.balance >= PAID_THRESHOLD)
    .map((d, index) => ({
      id: d.id,
      name: d.name,
      index,
      balance: d.balance,
      rate: monthlyRate(d.annualRate),
      minPayment: Math.max(0, d.minPayment),
      paidMonth: null as number | null,
    }));
  const rollsOver = strategy !== "minimum";
  const budget = rollsOver && extra > 0 ? extra : 0;

  const total = () => open.reduce((sum, d) => sum + d.balance, 0);
  const balances = [Math.round(total())];
  const payoffOrder: PayoffResult["payoffOrder"] = [];
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;

  while (payoffOrder.length < open.length && month < MAX_PAYOFF_MONTHS) {
    month += 1;
    let pool = budget;

    for (const debt of open) {
      if (debt.paidMonth !== null) {
        if (rollsOver) pool += debt.minPayment;
        continue;
      }
      const interest = debt.balance * debt.rate;
      debt.balance += interest;
      totalInterest += interest;

      const payment = Math.min(debt.minPayment, debt.balance);
      debt.balance -= payment;
      totalPaid += payment;
      if (rollsOver) pool += debt.minPayment - payment;
    }

    const targets = open
      .filter((d) => d.paidMonth === null)
      .sort((a, b) =>
        strategy === "avalanche"
          ? b.rate - a.rate || a.balance - b.balance || a.index - b.index
          : a.balance - b.balance || a.index - b.index
      );

    for (const debt of targets) {
      if (pool > 0 && debt.balance >= PAID_THRESHOLD) {
        const payment = Math.min(pool, debt.balance);
        debt.balance -= payment;
        totalPaid += payment;
        pool -= payment;
      }
      if (debt.balance < PAID_THRESHOLD) {
        debt.balance = 0;
        debt.paidMonth = month;
        payoffOrder.push({ id: debt.id, name: debt.name, month });
      }
    }

    balances.push(Math.round(total()));
  }

  return {
    strategy,
    paidOff: payoffOrder.length === open.length,
    months: month,
    totalInterest: Math.round(totalInterest),
    totalPaid: Math.round(totalPaid),
    balances,
    payoffOrder,
  };
}

/**
 * What is still owed on an installment with `remainingMonths` payments left.
 * Without interest that is simply payment × months; with interest it is the
 * present value of those payments, so paying the fixed amount clears the debt
 * in exactly `remainingMonths` months.
 */
export function getInstallmentPayoffBalance(
  payment: number,
  remainingMonths: number,
  annualRate: number | null | undefined
): number {
  if (payment <= 0 || remainingMonths <= 0) return 0;
  const rate = monthlyRate(annualRate);
  if (rate === 0) return payment * remainingMonths;
  return (payment * (1 - (1 + rate) ** -remainingMonths)) / rate;
}

/** Assumed card minimum, never more than the balance itself */
export function getCardMinimumPayment(balance: number): number {
  if (balance <= 0) return 0;
  return Math.min(
    balance,
    Math.max(Math.round(balance * CARD_MIN_PAYMENT_RATE), CARD_MIN_PAYMENT_FLOOR)
  );
}

type InstallmentDebtSource = Pick<
  Installment,
  | "id"
  | "item_name"
  | "total_amount"
  | "months"
  | "monthly_payment"
  | "start_month"
  | "status"
  | "interest_rate"
>;
type CardDebtSource = Pick<CreditCard, "id" | "name" | "interest_rate">;
type TransactionDebtSource = Pick<
  CreditTransaction,
  "card_id" | "amount" | "paid"
>;

/**
 * Debts for the payoff plan as of currentMonth: active installments with
 * months left, plus one debt per card holding unpaid transactions.
 */
export function buildPayoffDebts(
  installments: InstallmentDebtSource[],
  cards: CardDebtSource[],
  transactions: TransactionDebtSource[],
  currentMonth: string
): PayoffDebt[] {
  const debts: PayoffDebt[] = [];

  for (const installment of installments) {
    if (installment.status !== "active") continue;
    const remaining = getRemainingMonths(installment, currentMonth);
    const payment = getMonthlyPayment(installment);
    const annualRate = installment.interest_rate ?? 0;
    const balance = getInstallmentPayoffBalance(payment, remaining, annualRate);
    if (balance <= 0) continue;
    debts.push({
      id: installment.id,
      name: installment.item_name,
      kind: "installment",
      balance,
      annualRate,
      minPayment: payment,
    });
  }

  for (const card of cards) {
    const balance = transactions.reduce(
      (sum, t) => (t.card_id === card.id && !t.paid ? sum + t.amount : sum),
      0
    );
    if (balance <= 0) continue;
    debts.push({
      id: card.id,
      name: card.name,
      kind: "credit_card",
      balance,
      annualRate: card.interest_rate ?? 0,
      minPayment: getCardMinimumPayment(balance),
    });
  }

  return debts;
}
