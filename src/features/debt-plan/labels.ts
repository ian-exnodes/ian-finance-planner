import type { PayoffStrategy } from "@/lib/calculations";

export const STRATEGY_LABELS: Record<
  PayoffStrategy,
  { name: string; description: string }
> = {
  minimum: {
    name: "Chỉ trả tối thiểu",
    description: "Trả đúng số tối thiểu của từng khoản, không trả thêm.",
  },
  snowball: {
    name: "Snowball",
    description: "Dồn tiền dư vào khoản có dư nợ nhỏ nhất trước.",
  },
  avalanche: {
    name: "Avalanche",
    description: "Dồn tiền dư vào khoản có lãi suất cao nhất trước.",
  },
};

export const DEBT_KIND_LABELS = {
  installment: "Trả góp",
  credit_card: "Thẻ tín dụng",
} as const;
