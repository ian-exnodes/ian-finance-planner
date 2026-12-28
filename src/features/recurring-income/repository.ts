import { createClient } from "@/lib/supabase/server";
import type { RecurringIncome } from "@/types";
import type { RecurringIncomeValues } from "./schemas";

function toRow(values: RecurringIncomeValues) {
  return {
    name: values.name.trim(),
    amount: values.amount,
    start_month: values.start_month,
    end_month: values.end_month,
    notes: values.notes?.trim() ? values.notes.trim() : null,
  };
}

export async function getRecurringIncomes(): Promise<RecurringIncome[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring_incomes")
    .select("*")
    .order("start_month", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function createRecurringIncome(
  values: RecurringIncomeValues
): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("recurring_incomes")
    .insert({ user_id: user.id, ...toRow(values) });
  if (error) throw new Error(error.message);
}

export async function updateRecurringIncome(
  id: string,
  values: RecurringIncomeValues
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("recurring_incomes")
    .update(toRow(values))
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteRecurringIncome(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("recurring_incomes")
    .delete()
    .eq("id", id);
  if (error) throw new Error(error.message);
}
