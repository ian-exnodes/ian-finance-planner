import { createClient } from "@/lib/supabase/server";
import type { Payment, PaymentRecordSourceType } from "@/types";

/** Paid marks of fixed costs and installments for the months in [from, to] */
export async function getPaymentRecords(
  fromMonth: string,
  toMonth: string
): Promise<Payment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .gte("month", fromMonth)
    .lte("month", toMonth);
  if (error) throw new Error(error.message);
  return data;
}

/** Mark one period as paid; ticking twice keeps a single row */
export async function markPeriodPaid(input: {
  sourceType: PaymentRecordSourceType;
  sourceId: string;
  month: string;
  amount: number;
}): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("payments").upsert(
    {
      user_id: user.id,
      source_type: input.sourceType,
      source_id: input.sourceId,
      month: input.month,
      amount: input.amount,
      paid_at: new Date().toISOString(),
    },
    { onConflict: "user_id,source_type,source_id,month" }
  );
  if (error) throw new Error(error.message);
}

export async function unmarkPeriodPaid(input: {
  sourceType: PaymentRecordSourceType;
  sourceId: string;
  month: string;
}): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("payments")
    .delete()
    .eq("source_type", input.sourceType)
    .eq("source_id", input.sourceId)
    .eq("month", input.month);
  if (error) throw new Error(error.message);
}

/** A card statement is paid through its transactions' own paid flag */
export async function setCardStatementPaid(
  cardId: string,
  statementMonth: string,
  paid: boolean
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("credit_transactions")
    .update({ paid })
    .eq("card_id", cardId)
    .eq("statement_month", statementMonth);
  if (error) throw new Error(error.message);
}
