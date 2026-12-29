import type { PaymentSources } from "@/lib/calculations";
import { getFixedCosts } from "@/features/fixed-costs/repository";
import { getInstallments } from "@/features/installments/repository";
import {
  getCreditCards,
  getCreditTransactions,
} from "@/features/credit-cards/repository";

/** Everything the payment schedule is derived from — no table of its own */
export async function getPaymentSources(): Promise<PaymentSources> {
  const [fixedCosts, installments, creditCards, creditTransactions] =
    await Promise.all([
      getFixedCosts(),
      getInstallments(),
      getCreditCards(),
      getCreditTransactions(),
    ]);
  return { fixedCosts, installments, creditCards, creditTransactions };
}
