"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  recurringIncomeSchema,
  type RecurringIncomeValues,
} from "./schemas";
import {
  createRecurringIncome,
  deleteRecurringIncome,
  updateRecurringIncome,
} from "./repository";

type ActionResult = { error: string } | void;

const SAVE_ERROR = "Không thể lưu dữ liệu. Vui lòng thử lại.";
const DELETE_ERROR = "Không thể xóa dữ liệu. Vui lòng thử lại.";
const INVALID_ERROR = "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.";

function revalidateViews() {
  revalidatePath("/incomes");
  revalidatePath("/dashboard");
  revalidatePath("/wishlist");
}

export async function createRecurringIncomeAction(
  values: RecurringIncomeValues
): Promise<ActionResult> {
  const parsed = recurringIncomeSchema.safeParse(values);
  if (!parsed.success) return { error: INVALID_ERROR };

  try {
    await createRecurringIncome(parsed.data);
  } catch {
    return { error: SAVE_ERROR };
  }
  revalidateViews();
}

export async function updateRecurringIncomeAction(
  id: string,
  values: RecurringIncomeValues
): Promise<ActionResult> {
  const parsedId = z.string().uuid().safeParse(id);
  const parsed = recurringIncomeSchema.safeParse(values);
  if (!parsedId.success || !parsed.success) return { error: INVALID_ERROR };

  try {
    await updateRecurringIncome(parsedId.data, parsed.data);
  } catch {
    return { error: SAVE_ERROR };
  }
  revalidateViews();
}

export async function deleteRecurringIncomeAction(
  id: string
): Promise<ActionResult> {
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { error: INVALID_ERROR };

  try {
    await deleteRecurringIncome(parsedId.data);
  } catch {
    return { error: DELETE_ERROR };
  }
  revalidateViews();
}
