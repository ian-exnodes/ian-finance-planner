import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  TriangleAlert,
} from "lucide-react";

import {
  addMonths,
  getPaymentStatusesForMonth,
  splitPayments,
  type DatedPaymentStatus,
} from "@/lib/calculations";
import { monthOfDate, todayDateKey } from "@/lib/calculations/dates";
import { formatMonthVi, formatVND } from "@/lib/formatters";
import { CALENDAR_EXPORT_MONTHS } from "@/features/calendar/labels";
import { getPaymentSources } from "@/features/calendar/loader";
import { MonthGrid } from "@/features/calendar/month-grid";
import { PaymentsList } from "@/features/calendar/payments-list";
import { getPaymentRecords } from "@/features/payments/repository";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: monthParam } = await searchParams;
  const today = todayDateKey();
  const month =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)
      ? monthParam
      : monthOfDate(today);

  const [sources, records] = await Promise.all([
    getPaymentSources(),
    getPaymentRecords(month, month),
  ]);
  const payments = getPaymentStatusesForMonth(month, sources, records, today);
  const dated = payments.filter(
    (p): p is DatedPaymentStatus => p.date !== null
  );
  const undatedCount = payments.length - dated.length;
  const split = splitPayments(payments);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Lịch thanh toán</h1>
          <p className="text-sm text-muted-foreground">
            Ngày đến hạn của chi phí cố định, khoản trả góp và sao kê thẻ tín
            dụng.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/calendar/export" download>
            <Download className="mr-2 h-4 w-4" />
            Xuất lịch (.ics)
          </a>
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="outline" size="icon">
          <Link
            href={`/calendar?month=${addMonths(month, -1)}`}
            aria-label="Tháng trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="text-center">
          <p className="text-lg font-semibold">{formatMonthVi(month)}</p>
          {month !== monthOfDate(today) && (
            <Link
              href="/calendar"
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              Về tháng này
            </Link>
          )}
        </div>
        <Button asChild variant="outline" size="icon">
          <Link
            href={`/calendar?month=${addMonths(month, 1)}`}
            aria-label="Tháng sau"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="hidden md:block">
        <MonthGrid month={month} payments={dated} today={today} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Đến hạn trong tháng</CardTitle>
          <CardDescription>
            {payments.length === 0
              ? "Không có khoản nào phải trả trong tháng này."
              : `${payments.length} khoản · tổng ${formatVND(
                  split.total
                )} · đã trả ${formatVND(split.paid)} · còn lại ${formatVND(
                  split.remaining
                )}${
                  undatedCount > 0
                    ? ` · ${undatedCount} khoản chưa đặt ngày đến hạn`
                    : ""
                }`}
          </CardDescription>
        </CardHeader>
        {payments.length > 0 && (
          <CardContent>
            {split.overdueCount > 0 && (
              <p className="mb-2 flex items-center gap-1 text-sm font-medium text-destructive">
                <TriangleAlert className="h-4 w-4" />
                Quá hạn {split.overdueCount} khoản ·{" "}
                {formatVND(split.overdue)}
              </p>
            )}
            <PaymentsList payments={payments} />
          </CardContent>
        )}
      </Card>

      <p className="text-sm text-muted-foreground">
        Tích vào ô để đánh dấu đã trả cho đúng kỳ đó; bỏ tích để đánh dấu lại
        là chưa trả. Sao kê thẻ được tính là đã trả khi mọi giao dịch của kỳ
        đã trả. File .ics chứa lịch {CALENDAR_EXPORT_MONTHS} tháng kể từ
        tháng này (bỏ qua các kỳ đã trả), mở được bằng Google Calendar, Apple
        Calendar hoặc Outlook; mỗi khoản có nhắc trước 2 ngày. Ngày đến hạn 29–31 tự lùi về ngày cuối của
        tháng ngắn hơn.
      </p>
    </div>
  );
}
