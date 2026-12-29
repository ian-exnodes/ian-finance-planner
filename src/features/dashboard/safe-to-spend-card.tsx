import { TriangleAlert, Wallet } from "lucide-react";

import type { SafeToSpend } from "@/lib/calculations";
import { formatMonthVi, formatVND } from "@/lib/formatters";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SafeToSpendCard({
  safeToSpend,
  month,
}: {
  safeToSpend: SafeToSpend;
  month: string;
}) {
  const { amount, cardSpending, daysLeft, perDay, isOver } = safeToSpend;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Có thể tiêu
        </CardTitle>
        <CardDescription>
          {formatMonthVi(month)}: thu nhập trừ chi phí cố định, khoản phải trả
          và các khoản đã quẹt thẻ trong tháng.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isOver ? (
          <div>
            <p className="flex items-center gap-2 text-2xl font-semibold text-destructive">
              <TriangleAlert className="h-5 w-5" />
              Đã vượt {formatVND(Math.abs(amount))}
            </p>
            <p className="mt-1 text-sm text-destructive">
              Các khoản phải chi đã lớn hơn thu nhập của tháng.
            </p>
          </div>
        ) : (
          <div>
            <p className="flex items-center gap-2 text-2xl font-semibold">
              <Wallet className="h-5 w-5 text-muted-foreground" />
              {formatVND(amount)}
            </p>
            <p className="mt-1 text-sm font-medium">
              {perDay !== null
                ? `≈ ${formatVND(perDay)}/ngày cho ${daysLeft} ngày còn lại`
                : daysLeft === 0
                  ? "Tháng này đã qua."
                  : "Không còn khoản nào để tiêu thêm."}
            </p>
          </div>
        )}
        {cardSpending > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            Đã quẹt thẻ trong tháng: {formatVND(cardSpending)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
