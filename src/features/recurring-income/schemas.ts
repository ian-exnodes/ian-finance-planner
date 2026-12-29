import { z } from "zod";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const recurringIncomeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên khoản thu")
      .max(100, "Tên tối đa 100 ký tự"),
    amount: z.coerce
      .number({ invalid_type_error: "Vui lòng nhập số" })
      .positive("Số tiền phải lớn hơn 0"),
    start_month: z.string().regex(MONTH_PATTERN, "Vui lòng chọn tháng hợp lệ"),
    end_month: z.preprocess(
      (value) => (value === "" || value === undefined ? null : value),
      z.string().regex(MONTH_PATTERN, "Vui lòng chọn tháng hợp lệ").nullable()
    ),
    notes: z.string().max(500, "Ghi chú tối đa 500 ký tự").optional(),
  })
  .refine((v) => v.end_month === null || v.end_month >= v.start_month, {
    path: ["end_month"],
    message: "Tháng kết thúc phải từ tháng bắt đầu trở đi",
  });

export type RecurringIncomeValues = z.infer<typeof recurringIncomeSchema>;
