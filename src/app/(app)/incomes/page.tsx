import { Plus } from "lucide-react";

import { getIncomes } from "@/features/income/repository";
import { IncomeDialog } from "@/features/income/income-dialog";
import { IncomesTable } from "@/features/income/incomes-table";
import { RecurringIncomeDialog } from "@/features/recurring-income/recurring-income-dialog";
import { RecurringIncomesTable } from "@/features/recurring-income/recurring-incomes-table";
import { getRecurringIncomes } from "@/features/recurring-income/repository";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function IncomesPage() {
  const [incomes, recurringIncomes] = await Promise.all([
    getIncomes(),
    getRecurringIncomes(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Thu nhập</h1>
          <p className="text-sm text-muted-foreground">
            Thu nhập hằng tháng của bạn: lương, thưởng và các khoản khác.
          </p>
        </div>
        <IncomeDialog
          previousIncome={incomes[0]}
          trigger={
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Thêm thu nhập
            </Button>
          }
        />
      </div>

      {incomes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="font-medium">Chưa có dữ liệu thu nhập.</p>
            <p className="text-sm text-muted-foreground">
              Hãy thêm thu nhập hằng tháng để hệ thống tính toán dòng tiền
              chính xác hơn.
            </p>
          </CardContent>
        </Card>
      ) : (
        <IncomesTable incomes={incomes} />
      )}

      <section className="space-y-4" aria-labelledby="recurring-incomes-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="recurring-incomes-title" className="text-lg font-semibold">
              Thu nhập định kỳ hằng tháng
            </h2>
            <p className="text-sm text-muted-foreground">
              Dùng để dự báo những tháng chưa nhập thu nhập thực tế. Tháng đã
              có thu nhập thực tế thì luôn lấy số thực tế.
            </p>
          </div>
          <RecurringIncomeDialog
            trigger={
              <Button variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Thêm thu nhập định kỳ
              </Button>
            }
          />
        </div>
        {recurringIncomes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
              <p className="font-medium">Chưa có thu nhập định kỳ.</p>
              <p className="text-sm text-muted-foreground">
                Thêm lương hằng tháng để dashboard dự báo được 12 tháng tới.
              </p>
            </CardContent>
          </Card>
        ) : (
          <RecurringIncomesTable items={recurringIncomes} />
        )}
      </section>
    </div>
  );
}
