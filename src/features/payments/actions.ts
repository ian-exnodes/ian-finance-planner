"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getPaymentPeriodsForMonth } from "@/lib/calculations";
import { getPaymentSources } from "@/features/calendar/loader";
import {
  markPeriodPaid,
  setCardStatementPaid,
  unmarkPeriodPaid,
} from "./repository";

type ActionResult = { error: string } | void;

const SAVE_ERROR = "Không thể lưu dữ liệu. Vui lòng thử lại.";
const INVALID_ERROR = "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.";

const periodSchema = z.object({
  sourceType: z.enum(["fixed_cost", "installment", "credit_card"]),
  sourceId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  paid: z.boolean(),
});

export type SetPaymentPaidInput = z.infer<typeof periodSchema>;

/** Tick or untick one period ("kỳ") of a fixed cost, installment or card */
export async function setPaymentPaidAction(
  input: SetPaymentPaidInput
): Promise<ActionResult> {
  const parsed = periodSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_ERROR };
  const { sourceType, sourceId, month, paid } = parsed.data;

  try {
    if (sourceType === "credit_card") {
      await setCardStatementPaid(sourceId, month, paid);
    } else if (!paid) {
      await unmarkPeriodPaid({ sourceType, sourceId, month });
    } else {
      // The amount comes from the user's own data, never from the client
      const period = getPaymentPeriodsForMonth(
        month,
        await getPaymentSources()
      ).find((p) => p.sourceType === sourceType && p.sourceId === sourceId);
      if (!period) return { error: INVALID_ERROR };
      await markPeriodPaid({
        sourceType,
        sourceId,
        month,
        amount: period.amount,
      });
    }
  } catch {
    return { error: SAVE_ERROR };
  }

  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/fixed-costs");
  revalidatePath("/installments");
  revalidatePath("/credit-cards");
}
