import { buildPayoffDebts, monthFromDate } from "@/lib/calculations";
import {
  getCreditCards,
  getCreditTransactions,
} from "@/features/credit-cards/repository";
import { DebtPlanView } from "@/features/debt-plan/debt-plan-view";
import { getInstallments } from "@/features/installments/repository";
import { Card, CardContent } from "@/components/ui/card";

export default async function DebtPlanPage() {
  const [installments, cards, transactions] = await Promise.all([
    getInstallments(),
    getCreditCards(),
    getCreditTransactions(),
  ]);
  const currentMonth = monthFromDate(new Date());
  const debts = buildPayoffDebts(
    installments,
    cards,
    transactions,
    currentMonth
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Kế hoạch trả nợ</h1>
        <p className="text-sm text-muted-foreground">
          So sánh ba cách trả: chỉ trả tối thiểu, Snowball và Avalanche.
        </p>
      </div>

      {debts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="font-medium">Hiện không có khoản nợ nào.</p>
            <p className="text-sm text-muted-foreground">
              Kế hoạch lấy từ các khoản trả góp đang trả và giao dịch thẻ tín
              dụng chưa trả.
            </p>
          </CardContent>
        </Card>
      ) : (
        <DebtPlanView debts={debts} currentMonth={currentMonth} />
      )}
    </div>
  );
}
